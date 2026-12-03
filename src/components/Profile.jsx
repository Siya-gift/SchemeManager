import { useState, useEffect, useRef } from "react";
import luffyImg from "../images/PP_empty_icon.jpg";
import pen_edit from "../images/pen_edit.svg";
import { supabase } from "../lib/supabaseClient.js";
import { getAuthUserDisplayName } from "../lib/authUserName.js";
import toast from "react-hot-toast";
import SavingButton from "./SavingButton";

function Profile({
  toggleState,
  toggleMobileState,
  setToggleState,
  settoggleMobileState,
}) {
  const [name, setName] = useState("Account");
  const [email, setEmail] = useState(null);
  const [userProfilePicture, setUserProfilePicture] = useState("");
  const [phone, setPhone] = useState("");
  const [savedName, setSavedName] = useState("Account");
  const [savedPhone, setSavedPhone] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const savingProfileRef = useRef(false);
  const uploadingAvatarRef = useRef(false);

  useEffect(() => {
    let active = true;

    const fetchUserProfile = async () => {
      try {
        // 1. Get the currently logged-in user first so user.id is available
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user || !active) return;

        setEmail(user.email || "");

        const profileName =
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          "Account";
        const profilePhone =
          user.user_metadata?.phoneNumber ||
          user.user_metadata?.phone_number ||
          "";

        if (active) {
          setName(profileName);
          setSavedName(profileName);
          setPhone(profilePhone);
          setSavedPhone(profilePhone);
        }

        // 2. Check Storage first for an uploaded avatar
        let resolvedAvatar = "";

        try {
          const { data: files, error: storageError } = await supabase.storage
            .from("profile_pictures")
            .list(user.id, {
              limit: 20,
            });

          if (storageError) {
            throw storageError;
          }

          if (Array.isArray(files)) {
            const validFiles = files
              .filter(
                (file) => file?.name && file.name !== ".emptyFolderPlaceholder",
              )
              .sort(
                (a, b) =>
                  new Date(b.updated_at || b.created_at || 0).getTime() -
                  new Date(a.updated_at || a.created_at || 0).getTime(),
              );

            const latestFile = validFiles[0];
            if (latestFile) {
              const { data: publicUrlData } = supabase.storage
                .from("profile_pictures")
                .getPublicUrl(`${user.id}/${latestFile.name}`);

              if (publicUrlData?.publicUrl) {
                const version = new Date(
                  latestFile.updated_at || latestFile.created_at || Date.now(),
                ).getTime();
                const separator = publicUrlData.publicUrl.includes("?")
                  ? "&"
                  : "?";
                resolvedAvatar = `${publicUrlData.publicUrl}${separator}v=${version}`;
              }
            }
          }
        } catch (storageErr) {
          if (active) {
            toast.error(
              `Error fetching avatar from storage: ${storageErr?.message || "Unknown error"}`,
            );
          }
        }

        // 3. Check "Members" table if Storage didn't return a file
        const { data: memberData, error: dbError } = await supabase
          .from("Members")
          .select("member_name, profile_picture")
          .eq("id", user.id) // Change to .eq("email", user.email) if matched by email
          .maybeSingle();

        if (dbError) {
          throw dbError;
        }

        if (memberData && active) {
          if (memberData.member_name) {
            setName(memberData.member_name);
            setSavedName(memberData.member_name);
          }

          if (!resolvedAvatar && memberData.profile_picture) {
            resolvedAvatar = memberData.profile_picture;
          }
        }

        // 4. Fallback to Auth metadata avatar
        if (!resolvedAvatar) {
          resolvedAvatar =
            user.user_metadata?.avatar_url ||
            user.user_metadata?.profile_picture ||
            user.user_metadata?.picture ||
            "";
        }

        if (active) {
          setUserProfilePicture(resolvedAvatar);
        }
      } catch (error) {
        console.error("Error loading profile:", error?.message || error);
      }
    };

    fetchUserProfile();

    // Re-fetch when a user signs in or token refreshes without remounting
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        fetchUserProfile();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSaveProfile = async () => {
    if (savingProfileRef.current) return;

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      toast.error("Name is required.");
      return;
    }

    savingProfileRef.current = true;
    setIsSavingProfile(true);
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error("No authenticated user found.");

      const { error: authError } = await supabase.auth.updateUser({
        data: {
          name: trimmedName,
          full_name: trimmedName,
          phoneNumber: trimmedPhone,
        },
      });
      if (authError) throw authError;

      const { error: dbError } = await supabase
        .from("Members")
        .update({ member_name: trimmedName })
        .eq("id", user.id);

      if (dbError) throw dbError;

      setName(trimmedName);
      setPhone(trimmedPhone);
      setSavedName(trimmedName);
      setSavedPhone(trimmedPhone);
      toast.success("Profile updated!");
    } catch (error) {
      toast.error(`Could not update profile: ${error.message}`);
    } finally {
      savingProfileRef.current = false;
      setIsSavingProfile(false);
    }
  };

  const handleCancelProfile = () => {
    setName(savedName);
    setPhone(savedPhone);
  };

  const handleUpdateAvatar = async (event) => {
    const file = event.target.files?.[0];
    if (!file || uploadingAvatarRef.current) return;

    uploadingAvatarRef.current = true;
    setIsUploadingAvatar(true);
    try {
      // 1. Get the currently authenticated user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        throw userError || new Error("No authenticated user found.");
      }

      // 2. Create a unique file path (e.g., "user-id/1731880000.png")
      const fileExt = file.name.split(".").pop();
      const filePath = `${user.id}/${Date.now()}.${fileExt}`;

      // 3. Upload image to your Supabase Storage bucket (replace "avatars" with your bucket name)
      const { error: uploadError } = await supabase.storage
        .from("profile_pictures")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // 4. Retrieve the public URL for the uploaded image
      const {
        data: { publicUrl },
      } = supabase.storage.from("profile_pictures").getPublicUrl(filePath);

      // 5. Update Supabase Auth user metadata
      const { error: authError } = await supabase.auth.updateUser({
        data: { profile_pictures: publicUrl },
      });
      if (authError) throw authError;

      // 6. Update the "Members" table
      const { error: dbError } = await supabase
        .from("Members")
        .update({ profile_picture: publicUrl }) // Replace 'avatar_url' with your exact column name
        .eq("id", user.id); // Change to .eq("email", user.email) if matched by email

      if (dbError) throw dbError;

      // Optional: Update local React state so the UI refreshes immediately
      setUserProfilePicture(publicUrl);
      toast.success("Avatar updated!");
    } catch (error) {
      toast.error(`Could not update avatar: ${error.message}`);
    } finally {
      uploadingAvatarRef.current = false;
      setIsUploadingAvatar(false);
      event.target.value = "";
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.target.blur();
    }
  };

  return (
    <div
      className={`Profile w-full min-h-screen p-4 
        md:p-8  ${toggleMobileState === 0 ? "block" : "hidden"} 
        ${toggleState === 0 ? "md:block" : "md:hidden"}`}
    >
      <div className="hearder flex flex-col md:flex-row justify-between items-center py-5 px-6 glass mb-4">
        <h1 className="text-3xl font-bold text-white">Profile</h1>
      </div>

      <div className="glass p-10">
        <div
          onClick={() => {
            setToggleState(6);
            settoggleMobileState(6);
          }}
          className="group text-[11px] cursor-pointer flex items-center gap-3 text-white"
        >
          <i className="fa-solid fa-chevron-left  transition-transform group-hover:-translate-x-1 group-focus:-translate-x-1" />
          <h3>Back to Setings</h3>
        </div>

        <div className="flex flex-col w-full my-6">
          {/* pp here */}
          <div className="w-full">
            <div className="relative inline-block">
              <input
                id="avatar-input"
                type="file"
                accept="image/*"
                onChange={handleUpdateAvatar}
                disabled={isUploadingAvatar}
                className="hidden"
              />

              <label
                htmlFor="avatar-input"
                aria-disabled={isUploadingAvatar}
                className={`group relative block rounded-full overflow-hidden ${
                  isUploadingAvatar ? "cursor-not-allowed" : "cursor-pointer"
                }`}
              >
                <img
                  src={userProfilePicture ? userProfilePicture : luffyImg}
                  className="h-30 aspect-square rounded-full object-cover transition"
                  alt="Profile"
                />

                {/* Hover Plus Overlay */}
                <div className={`absolute inset-0 flex items-center justify-center bg-black/50 transition-opacity duration-200 ${
                  isUploadingAvatar
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100"
                }`}>
                  {isUploadingAvatar ? (
                    <div className="dot-loader" role="status" aria-label="Saving">
                      <span className="dot"></span>
                      <span className="dot"></span>
                      <span className="dot"></span>
                      <span className="dot"></span>
                    </div>
                  ) : (
                    <svg
                      xmlns="http://w3.org"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-8 h-8 text-white/90 transition-all duration-200"
                    >
                      <path d="M5 12h14" />
                      <path d="M12 5v14" />
                    </svg>
                  )}
                </div>
              </label>

              {/* Always-Visible Pen Badge */}
              <label
                htmlFor="avatar-input"
                aria-disabled={isUploadingAvatar}
                className={`absolute bottom-1 right-1 bg-neutral-800 hover:bg-neutral-700 p-2 rounded-full border border-white/20 shadow-md transition ${
                  isUploadingAvatar
                    ? "cursor-not-allowed opacity-60"
                    : "cursor-pointer"
                }`}
              >
                <img src={pen_edit} alt="Edit avatar" className="w-4 h-4" />
              </label>
            </div>

            <p className="text-white font-medium text-sm mt-2">{email}</p>
          </div>

          <h3 className="text-[24px] text-white/70 font-bold mt-7">
            My Account info
          </h3>
          <div className="flex flex-col">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center w-full max-w-md gap-2 mt-3">
              <strong className="text-white text-sm sm:text-base">Name:</strong>

              <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
                <input
                  id="name-input"
                  className="bg-transparent text-white outline-none focus:ring-1 focus:ring-white/40 rounded px-2 py-1 w-full sm:w-48 text-sm sm:text-base"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  onKeyDown={handleKeyDown}
                  type="text"
                  placeholder="example: Johnson"
                />

                <label htmlFor="name-input" className="cursor-pointer shrink-0">
                  <img className="h-5 w-5" src={pen_edit} alt="edit" />
                </label>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center w-full max-w-md gap-2 mt-3">
              <strong className="text-white text-sm sm:text-base">Phone number:</strong>

              <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
                <input
                  id="phone-input"
                  className="bg-transparent text-white outline-none focus:ring-1 focus:ring-white/40 rounded px-2 py-1 w-full sm:w-48 text-sm sm:text-base"
                  onChange={(e) => setPhone(e.target.value)}
                  value={phone}
                  type="tel"
                  placeholder="e.g. 072 567 8900"
                  onKeyDown={handleKeyDown}
                />

                <label
                  htmlFor="phone-input"
                  className="cursor-pointer shrink-0"
                >
                  <img className="h-5 w-5" src={pen_edit} alt="edit" />
                </label>
              </div>
            </div>
            <div className="flex gap-3 items-center mt-7">
               <SavingButton
                 type="button"
                 onClick={handleSaveProfile}
                 loading={isSavingProfile}
                 className="py-3 px-6 bg-white rounded-2xl text-sm text-slate-800 hover:-translate-y-1 transition-all duration-200 cursor-pointer focus-within:outline"
               >
                 Save
               </SavingButton>
               <button
                 type="button"
                 onClick={handleCancelProfile}
                 className="py-3 px-6 bg-slate-800 rounded-2xl text-sm text-white hover:-translate-y-1 transition-all duration-200 cursor-pointer focus-within:outline"
               >
                 Cancel
               </button>
            </div>
           
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;

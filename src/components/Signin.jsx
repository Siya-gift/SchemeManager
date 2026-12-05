import React from "react";
import { useState, useEffect } from "react";
import loginSMbg from "../images/loginSMbg.svg";
import loginMDbg from "../images/loginMDbg.svg";
import logo from "../images/logo_h.png";
import { Link } from "react-router-dom";
import BackButton from "./BackButton";
import PrimaryBtn5 from "./PrimaryBtn5";
import { toast } from "react-hot-toast";
import { supabase } from "../lib/supabaseClient.js";
import { useNavigate } from "react-router-dom";
import SignGoogleBtn from "./SignGoogleBtn.jsx";

const REMEMBERED_EMAIL_KEY = "schememanager-remembered-email";

function Signin() {
  const btnSignin = "Sign in";
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const [username, setUsername] = useState(
    () => localStorage.getItem(REMEMBERED_EMAIL_KEY) || "",
  );
  const [rememberEmail, setRememberEmail] = useState(() =>
    Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY)),
  );
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignin = async (e) => {
    e.preventDefault();
    const trimmedEmail = username.trim();

    if (trimmedEmail === "" || password.trim() === "") {
      toast.error("Email and password cannot be empty");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      if (data?.user) {
        if (rememberEmail) {
          localStorage.setItem(REMEMBERED_EMAIL_KEY, trimmedEmail);
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
        toast.success("Signed in successfully!");
        navigate("/Dashboard", { replace: true });
      } else {
        toast.error("An unexpected error occurred. Please try again.");
      }
    } catch (signinError) {
      const message =
        signinError instanceof Error
          ? signinError.message
          : "Unable to sign in. Please try again.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignin = async () => {
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        toast.error(error.message);
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not start Google sign-in. Please try again.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const [email, setEmail] = useState("");

  const [isResetting, setIsResetting] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Countdown timer effect
  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [cooldown]);

  const handleForgotPassword = async (e) => {
    e.preventDefault();

    // Block clicks while sending or during cooldown
    if (isResetting || cooldown > 0) return;

    const targetEmail = username.trim();
    if (!targetEmail) {
      toast.error("Please enter your email address first.");
      return;
    }

    setIsResetting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
        redirectTo: `${window.location.origin}/UpdatePassword`,
      });

      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Password reset email sent! Check your inbox.");
        setCooldown(60); // Start 60-second cooldown on success
      }
    } catch (resetError) {
      const message =
        resetError instanceof Error
          ? resetError.message
          : "Unable to send a password reset email. Please try again.";
      toast.error(message);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="bg-[#1E1E1E]">
      <div className="relative flex justify-center items-center min-h-208 md:h-300 w-screen md:w-full bg-[conic-gradient(from_90deg_at_50%_50%,rgba(3,104,255,0.2)_-29.42deg,rgba(0,255,157,0.3)_122.88deg,rgba(3,104,255,0.2)_330.58deg,rgba(0,255,157,0.3)_482.88deg)]">
        {" "}
        <img
          className="w-35 h-10 absolute top-4 left-2 object-contain  z-10 "
          src={logo}
          alt="Logo"
        />
        <div className=" absolute inset-0 rounded-2xl [anchor-name:--signfooter]">
          <img
            src={loginSMbg}
            alt="Sign Background"
            className="md:hidden absolute inset-0 w-full h-full object-contain"
          />
          <img
            src={loginMDbg}
            alt="Sign Background"
            className="hidden md:block absolute inset-0 w-full h-full md:h-[70%] object-contain"
          />
        </div>
        <p className="absolute bottom-[anchor(--signfooter_bottom)] left-[anchor(--signfooter_left)] -translate-y-8 w-full text-center font-['Rajdhani'] text-[12px] text-white/70">
          Powered by Scheme Manager Pro
        </p>
        <div className=" h-[70%] md:h-[67%]  flex flex-col md:-translate-y-10 justify-center items-center gap-4 md:gap-8 w-[80%] md:w-[50%] z-10">
          <div className="flex w-full  flex-row justify-left items-center gap-8">
            <BackButton
              className="group z-10 items-center text-white gap-1 inline-flex cursor-pointer"
            >
              <i className="fa-solid fa-chevron-left text-[14px] transition-transform group-hover:-translate-x-1 group-focus:-translate-x-1" />
              <span className="font-['Rajdhani'] font-normal text-[16px] leading-5 text-white">
                Back
              </span>
            </BackButton>

            <div className="font-['Rajdhani'] font-thin text-[20px] leading-6 text-white">
              Welcome, <br /> please{" "}
              <span className="bg-linear-to-r from-[#00FF9D] from-[35.58%] to-[#0368FF] to-[94.71%] bg-clip-text text-transparent font-thin">
                Sign in
              </span>
            </div>
          </div>

          <div className="flex justify-center w-full h-full z-999">
            <form
              className="flex flex-col gap-4 w-[90%] mt-4"
              onSubmit={handleSignin}
            >
              <label className="font-['Rajdhani'] font-thin text-[16px] leading-2 text-white">
                Email
              </label>
              <input
                onChange={(e) => setUsername(e.target.value)}
                value={username}
                type="email"
                name="email"
                autoComplete="username"
                required
                placeholder="J...@gmail.com"
                className="h-10 bg-[#F2F2F2] border border-[#D9D9D9] placeholder:font-['Rajdhani'] rounded-lg px-3 py-2 w-full text-slate-600 text-[14px] font-['Rajdhani']"
              />
              <label className="font-['Rajdhani'] font-thin text-[16px] leading-2 text-white">
                Password
              </label>
              <div className="relative w-full">
                <input
                  onChange={(e) => setPassword(e.target.value)}
                  value={password}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  required
                  placeholder="• • • • • • • • •"
                  className="h-10 bg-[#F2F2F2] border border-[#D9D9D9] placeholder:font-['Poppins'] rounded-lg px-3 py-2 pr-10 w-full text-slate-600 text-[14px] font-['Rajdhani']"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 cursor-pointer focus:outline-none"
                >
                  {showPassword ? (
                    /* Eye Slash Icon */
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="w-5 h-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                      />
                    </svg>
                  ) : (
                    /* Eye Icon */
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="w-5 h-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  )}
                </button>
              </div>

              <div className="flex flex-col flex-end">
                <div className="flex justify-center items-center gap-2">
                  <div className="p-px bg-linear-to-r from-[#0368FF] to-[#00FF9D] rounded-sm">
                    <input
                      id="rememberMe"
                      type="checkbox"
                      checked={rememberEmail}
                      onChange={(e) => setRememberEmail(e.target.checked)}
                      className="w-3.5 h-3.5 bg-[#F2F2F2] checked:bg-transparent rounded-[3px] border-none appearance-none checked:bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22%23fff%22%3E%3Cpath%20fill-rule%3D%22evenodd%22%20d%3D%22M16.707%205.293a1%201%200%20010%201.414l-8%208a1%201%200%2001-1.414%200l-4-4a1%201%200%20011.414-1.414L8%2012.586l7.293-7.293a1%201%200%20011.414%200z%22%20clip-rule%3D%22evenodd%22%2F%3E%3C%2Fsvg%3E')] bg-center bg-no-repeat bg-size-[10px_10px] cursor-pointer block"
                    />
                  </div>

                  <div className="flex gap-6 justify-start">
                    <label
                      className="font-['Rajdhani'] font-thin text-[12px] text-[#FFFFFF]"
                      htmlFor="rememberMe"
                    >
                      Remember me
                    </label>
                    <label
                      onClick={handleForgotPassword}
                      className={`font-['Rajdhani'] font-thin text-[12px] text-[#FFFFFF] underline transition-all duration-200 ${
                        isResetting || cooldown > 0
                          ? "opacity-50 pointer-events-none cursor-not-allowed"
                          : "hover:text-blue-100 hover:translate-y-[-0.8px] cursor-pointer"
                      }`}
                    >
                      {isResetting
                        ? "Sending..."
                        : cooldown > 0
                          ? `Resend in ${cooldown}s`
                          : "Forgot password"}
                    </label>
                  </div>
                </div>
                <SignGoogleBtn
                  onClick={handleGoogleSignin}
                  text="Continue with Google"
                />

                <div className="mt-4 flex justify-between items-center w-[110%]">
                  <p className="font-['Rajdhani'] font-thin text-[11px] text-white">
                    Don't have an account?{" "}
                    <Link
                      to="/Signup"
                      className="underline font-thin hover:text-gray-200"
                    >
                      Sign up
                    </Link>
                  </p>
                  <PrimaryBtn5
                    type="submit"
                    btnSignup={btnSignin}
                    loading={loading}
                  />
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Signin;

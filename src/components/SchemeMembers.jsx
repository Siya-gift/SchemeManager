import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import MemberAccountStatement from "../invoice/MemberAccountStatement";
import Notifications from "./Notifications";
import { supabase } from "../lib/supabaseClient";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { useQuickCount } from "../hooks/useQuickCount";
import SavingButton from "./SavingButton";
import DateModeBadge from "./DateModeBadge";

function SchemeMembers({
  schemeLoadBtn,
  paymentSaving,
  insightsMemberToOpen,
  setInsightsMemberToOpen,
  isSavingMembers,
  isUpdatingScheme,
  isDeletingScheme,
  toggleState,
  toggleMobileState,
  openCalender,
  formattedDate,
  dateMode,
  schemes,
  schemeSelected,
  schemeSelectedState,
  updateScheme,
  deleteScheme,
  selectedSchemeName,
  allMembers,
  handleConfirmPayment,
  filteredMembers,
  member_users,
  members,
  setMembers,
  addMore,
  searchState,
  setSearchState,
  totalSchemeYearlyContribution,
  payingMember,
  setPayingMember,
  accordionData,
  saveMember,
  updateMember,
  setNewMember,
  newMember,
  setIsAddMember,
  isAddMember,
  setPaymentMethod,
  getMemberStatus,
  toast,
  setLatestTransactions,
  isEditMember,
  setIsEditMember,
  isAddSchemeModal,
  setAddSchemeModal,
  newScheme,
  setNewScheme,
  newSchemeAmount,
  setNewSchemeAmount,
  newSchemeStartingBal,
  setNewSchemeStartingBal,
  handleSchemeNameInputChange,
  handleSchemeAmountInputChange,
  handleSchemeStartingBalInputChange,
  handleSchemeDateInputChange,
  handleSchemeYearInputChange,
  newSchemeDate,
  setNewSchemeDate,
  newSchemeYear,
  setNewSchemeYear,
  saveScheme,
  dash_schemes,
}) {
  const [isDotMenu, setisDotMenu] = useState(false);
  const [activeMenuIdx, setActiveMenuIdx] = useState(null);
  const [isDotMenuState, setisDotMenuState] = useState("hidden");
  const [searchList, setsearchList] = useState("");
  const [searchHistory, setSearchHistory] = useState("");
  const [txtListState, setTxtListState] = useState(false);
  const [editMember, setEditMember] = useState(null);
  const [editMemberContribution, setEditMemberContribution] = useState(0);
  const [isDeletingMember, setIsDeletingMember] = useState(false);
  const [isUpdatingMember, setIsUpdatingMember] = useState(false);
  const [editSchemeName, setEditSchemeName] = useState(null);
  const [editSchemeAmount, setEditSchemeAmount] = useState(null);
  const [editSchemeStartingBal, setEditSchemeStartingBal] = useState(null);
  const [editSchemeDate, setEditSchemeDate] = useState(new Date().getMonth());
  const [editSchemeYear, setEditSchemeYear] = useState(
    new Date().getFullYear(),
  );
  const [editSchemeId, setEditSchemeId] = useState(null);
  const [deleteTargetIndex, setDeleteTargetIndex] = useState(null);
  const [deleteSchemeTargetId, setDeleteSchemeTargetId] = useState(null);
  const [editingMember, setEditingMember] = useState(null);
  const [PDFdata, setPDFdata] = useState(null);
  const [PDFMemberdata, setPDFMemberdata] = useState(null);

  //popups states
  const [isDeleteMember, setIsDeleteMember] = useState(false);
  const [isDeleteScheme, setIsDeleteScheme] = useState(false);
  const [isEditScheme, setIsEditScheme] = useState(false);
  const [isDeletePaymentHist, setIsDeletePaymentHist] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [isEditPaymentHist, setIsEditPaymentHist] = useState(false);
  const [isPaymentHistoryModal, setPaymentHistoryModal] = useState(false);
  const [showPdf, setShowPdf] = useState(false);
  const [isInviteMember, setIsInviteMember] = useState(false);

  const [member, setMember] = useState("");

  const [newPaymentValue, setNewPaymentValue] = useState("");
  const [payingMemberId, setPayingMemberId] = useState(null);

  const searchFunc = (e) => {
    setSearchState(e.target.value);
  };

  const scrollOnList = (event) => {
    const position = event.currentTarget.scrollTop;

    if (position > 0) {
      setTxtListState(true);
    } else {
      setTxtListState(false);
    }
  };

  const toggleDotMenu = (idx) => {
    setisDotMenu(!isDotMenu);
    setActiveMenuIdx(activeMenuIdx === idx ? null : idx);
  };

  const openAddMember = () => {
    setIsAddMember((prev) => !prev);
    if (isAddMember) {
      setIsAddMember(false);
    } else {
      setIsAddMember(true);
    }
  };

  const preventScroll = (e) => {
    e.preventDefault();
  };

  window.deleteMemberCan = (idx) => {
    const memberElement = document.getElementById(`member-${idx}`);

    if (memberElement) {
      memberElement.remove();
    }
  };

  const handleInputChange = (e) => setNewMember(e.target.value);

  //Edit
  const handleInputChangeEdit = (e) => {
    setEditMember(e.target.value);
  };
  const handleSchemeInputChangeEdit = (e) => {
    setEditSchemeName(e.target.value);
  };
  const handleAmountInputChangeEdit = (e) => {
    const numericString = e.target.value.replace(/[^0-9]/g, "");
    const cents = parseInt(numericString || "0", 10);
    setEditSchemeAmount(cents / 100);
  };
  const handleStartingBalInputChangeEdit = (e) => {
    const numericString = e.target.value.replace(/[^0-9]/g, "");
    const cents = parseInt(numericString || "0", 10);
    setEditSchemeStartingBal(cents / 100);
  };
  const handleDateInputChangeEdit = (e) => {
    setEditSchemeDate(Number(e.target.value));
  };
  const handleYearInputChangeEdit = (e) => {
    setEditSchemeYear(Number(e.target.value));
  };

  //paying modal
  const handleExpenseAmountInputChange = (e) => {
    const numericString = e.target.value.replace(/[^0-9]/g, "");
    const cents = parseInt(numericString || "0", 10);
    setNewPaymentValue(cents / 100);
  };

  const deleteMember = (id) => {
    setActiveMenuIdx(null);
    setIsDeleteMember(true);
    setDeleteTargetIndex(id);
  };

  const deleteSchemeModal = (schemeId) => {
    setIsDeleteScheme(true);
    setDeleteSchemeTargetId(schemeId);
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case "Paid":
        return "bg-green-100 text-green-800";
      case "Ahead":
        return "bg-blue-100 text-blue-800";
      case "Awaiting Payment":
        return "bg-amber-100 text-amber-800";
      case "Pending":
        return "bg-slate-100 text-slate-700";
      default:
        return "bg-red-100 text-red-800";
    }
  };

  const removeMember = async () => {
    if (deleteTargetIndex === null) return;
    const memberToDelete = members.find(
      (member) => String(member.id) === String(deleteTargetIndex),
    );
    if (!memberToDelete) return;

    setIsDeletingMember(true);
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        toast.error("Sign in to delete members.");
        return;
      }

      const { error: paymentError } = await supabase
        .from("schemes_transactions")
        .delete()
        .eq("member_id", user.id)
        .eq("trans_user_id", deleteTargetIndex);
      if (paymentError) throw paymentError;

      const { data: deletedMember, error: memberError } = await supabase
        .from("Users")
        .delete()
        .eq("id", deleteTargetIndex)
        .eq("member_id", user.id)
        .select("id")
        .maybeSingle();
      if (memberError) throw memberError;
      if (!deletedMember) {
        toast.error("Member could not be deleted.");
        return;
      }

      setMembers((prevMembers) =>
        prevMembers.filter(
          (member) => String(member.id) !== String(deleteTargetIndex),
        ),
      );
      setLatestTransactions((prevTransactions) => [
        {
          occuredPeriod: new Date().toLocaleString("en-US", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          }),
          memberName: memberToDelete.memberName || "N/A",
          transactionScheme: selectedSchemeName,
          date: new Date().toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          description: "Deleted Member",
          amount: memberToDelete.memberName || "N/A",
        },
        ...prevTransactions,
      ]);
      setIsDeleteMember(false);
      setDeleteTargetIndex(null);
      toast.success("Deleted Member", { className: "notifier_bg" });
    } catch (error) {
      console.error("Could not delete member:", error);
      toast.error(error.message || "Could not delete member.");
    } finally {
      setIsDeletingMember(false);
    }
  };

  const removeScheme = async () => {
    if (deleteSchemeTargetId === null) return;

    const deleted = await deleteScheme(deleteSchemeTargetId);
    if (deleted) {
      setIsDeleteScheme(false);
      setDeleteSchemeTargetId(null);
    }
  };

  const payingModal = (selectedMember) => {
    setActiveMenuIdx(null);
    setIsPaying(true);
    setPayingMember(selectedMember.memberName);
    setPayingMemberId(selectedMember.id);
  };

  const [editingId, setEditingId] = useState(null);
  const editModal = (member) => {
    setActiveMenuIdx(null);
    setIsEditMember(true);
    setEditMember(member.memberName ?? member.user_name ?? "");
    setEditMemberContribution(
      Number(
        member.scheme_Monthly_contribution ??
          member.scheme_Monthly_contribution ??
          member.monthlyContribution ??
          0,
      ) || 0,
    );
    setEditingId(member.id);
  };

  const editSchemeModal = (scheme) => {
    let schemeDate = new Date(
      scheme.starting_bal_date ?? scheme.created_at ?? scheme.date,
    );
    const startingBalDate = scheme.starting_bal_date;

    if (
      typeof startingBalDate === "string" &&
      !Number.isNaN(Date.parse(startingBalDate))
    ) {
      schemeDate = new Date(startingBalDate);
    } else if (typeof startingBalDate === "string") {
      const monthYearMatch = startingBalDate
        .trim()
        .match(/^([A-Za-z]+)\s+(\d{4})$/);
      if (monthYearMatch) {
        const monthIndex = [
          "January",
          "February",
          "March",
          "April",
          "May",
          "June",
          "July",
          "August",
          "September",
          "October",
          "November",
          "December",
        ].findIndex(
          (month) => month.toLowerCase() === monthYearMatch[1].toLowerCase(),
        );
        if (monthIndex >= 0) {
          schemeDate = new Date(Number(monthYearMatch[2]), monthIndex, 1);
        }
      }
    }
    const validDate = !Number.isNaN(schemeDate.getTime());

    setIsEditScheme(true);
    setEditSchemeId(scheme.id);
    setEditSchemeName(scheme.scheme);
    setEditSchemeAmount(
      Number(scheme.monthly_contribution ?? scheme.monthlyContribution) || 0,
    );
    setEditSchemeStartingBal(
      Number(scheme.starting_bal ?? scheme.startingBal) || 0,
    );
    setEditSchemeDate(
      validDate ? schemeDate.getMonth() : new Date().getMonth(),
    );
    setEditSchemeYear(
      validDate ? schemeDate.getFullYear() : new Date().getFullYear(),
    );
  };

  const saveEditedScheme = async () => {
    if (editSchemeId === null) return;

    const saved = await updateScheme(editSchemeId, {
      scheme: editSchemeName,
      monthlyContribution: editSchemeAmount,
      startingBal: editSchemeStartingBal,
      date: new Date(editSchemeYear, editSchemeDate, 1).toISOString(),
      month: editSchemeDate,
      year: editSchemeYear,
    }, setEditSchemeName);

    if (saved) {
      setIsEditScheme(false);
      setEditSchemeId(null);
    }
  };

  const addSchemeModal = () => {
    setAddSchemeModal(true);
  };

  const paymentHistoryModal = (member) => {
    setMember(member.memberName ?? member.user_name ?? "");
    setSearchHistory("");
    setOpenIndex(0);
    setPayingMember(member.memberName ?? member.user_name ?? "");
    setPayingMemberId(member.id);
    setPDFMemberdata(member);
    setPaymentHistoryModal(true);
  };

  const [openIndex, setOpenIndex] = useState(0);
  const toggleAccordion = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const formatDate = (dateString, format = { month: "long" }) => {
    if (!dateString || dateString === "") return "-";
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? "-" : date.toLocaleString("default", format);
  };

  const pdfGenerator = (data) => {
    const currentYear = new Date().getFullYear();
    const memberData = data.filter(
      (item) =>
        String(item.userId) ===
          String(insightsMemberToOpen?.id ?? payingMemberId) &&
        parseInt(item.year) === currentYear,
    );
    setPDFdata(memberData);
    setShowPdf(!showPdf);
  };

  useEffect(() => {
    let active = true;
    let usersChannel = null;

    const normalizeMember = (row) => ({
      ...row,
      memberName: row.user_name ?? row.member_name ?? "",
      joinedDate: row.joined_date ?? row.joinedDate ?? "",
      schemeName: row.scheme_name ?? row.schemeName ?? "",
      totPaid: Number(row.tot_paid ?? row.totPaid ?? 0),
      monthlyContribution:
        Number(
          row.scheme_Monthly_contribution ??
            row.monthlyContribution ??
            row.monthly_contribution ??
            0,
        ) || 0,
      transactions: Array.isArray(row.transactions) ? row.transactions : [],
    });

    const applyRealtimeEvent = (currentMembers, payload) => {
      const eventId = payload.new?.id ?? payload.old?.id;

      if (payload.eventType === "DELETE") {
        return currentMembers.filter(
          (member) => String(member.id) !== String(eventId),
        );
      }

      const updatedMember = normalizeMember(payload.new);
      const existingIndex = currentMembers.findIndex(
        (member) => String(member.id) === String(updatedMember.id),
      );

      if (existingIndex < 0) {
        return [...currentMembers, updatedMember];
      }

      return currentMembers.map((member, index) =>
        index === existingIndex ? updatedMember : member,
      );
    };

    async function fetchMembers() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError || !authData?.user) {
          toast.error(authError?.message || "User not authenticated!");
          return;
        }

        const pendingEvents = [];
        let initialLoadComplete = false;
        usersChannel = supabase
          .channel(`scheme-members-users-${crypto.randomUUID()}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "Users",
              filter: `member_id=eq.${authData.user.id}`,
            },
            (payload) => {
              if (!active) return;

              if (!initialLoadComplete) {
                pendingEvents.push(payload);
                return;
              }

              setMembers((currentMembers) =>
                applyRealtimeEvent(currentMembers, payload),
              );
            },
          );

        try {
          await new Promise((resolve, reject) => {
            usersChannel.subscribe((status, error) => {
              if (status === "SUBSCRIBED") {
                resolve();
              } else if (
                status === "CHANNEL_ERROR" ||
                status === "TIMED_OUT" ||
                status === "CLOSED"
              ) {
                reject(error || new Error(`Realtime subscription ${status}`));
              }
            });
          });
        } catch (subscriptionError) {
          console.error(
            "Could not subscribe to member updates:",
            subscriptionError,
          );
          if (active) {
            toast.error("Live member updates are unavailable.");
          }
        }

        const { data: membersOfSchemeData, error: fetchError } = await supabase
          .from("Users")
          .select("*")
          .eq("member_id", authData.user.id);

        if (fetchError) {
          throw fetchError;
        }

        if (!active) return;

        const fetchedMembers = (membersOfSchemeData || []).map(normalizeMember);
        const reconciledMembers = pendingEvents.reduce(
          applyRealtimeEvent,
          fetchedMembers,
        );
        initialLoadComplete = true;
        setMembers(reconciledMembers);
      } catch (error) {
        if (active) {
          console.error("Could not fetch scheme members:", error);
          toast.custom(
            (t) => (
              <div
                className={`${
                  t.visible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 -translate-y-2"
                } transition-all duration-200 max-w-md w-full bg-white border border-slate-200 border-l-4 border-l-blue-400 shadow-lg rounded-xl p-4 flex items-start gap-3.5`}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-400">
                  <i
                    className="fa-solid fa-circle-exclamation text-sm"
                    aria-hidden="true"
                  ></i>
                </div>

                <div className="flex-1 text-sm leading-relaxed text-slate-600">
                  <p className="font-semibold text-slate-900 mb-0.5">No Data</p>
                  <p>Failed to fetch Members of {selectedSchemeName}</p>
                </div>

                <button
                  type="button"
                  onClick={() => toast.dismiss(t.id)}
                  aria-label="Dismiss"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <i
                    className="fa-solid fa-xmark text-xs"
                    aria-hidden="true"
                  ></i>
                </button>
              </div>
            ),
            { duration: 9000 },
          );
        }
      }
    }

    fetchMembers();
    return () => {
      active = false;
      if (usersChannel) {
        supabase.removeChannel(usersChannel);
      }
    };
  }, [setMembers, toast]);

  //animations
  const { displayCount, countRef: memberCountRef } = useQuickCount(
    filteredMembers.length,
  );

  return (
    <div
      className={`schemeMembers w-full min-h-screen p-4 md:p-5
        ${toggleMobileState === 2 ? "block" : "hidden"} 
        ${toggleState === 2 ? "md:block" : "md:hidden"}
        `}
    >
      {/* Header: Stacks on mobile, side-by-side on md+ */}
      <div className="hearder flex flex-col md:flex-row justify-between items-center py-5 px-6 glass mb-6 gap-4">
        <h1 className="text-3xl font-bold text-white w-full md:w-auto text-center md:text-left">
          Scheme & Members
        </h1>
        <div className="flex flex-wrap justify-center md:justify-end items-center gap-4 text-white">
          <h5 className="text-white/50 text-[clamp(0.875rem,1vw+0.5rem,1.125rem)] whitespace-nowrap">
            Filter by date:
          </h5>
          <h3 className="text-light cursor-pointer hover:text-white/80 uppercase text-[clamp(0.875rem,1vw+0.5rem,1.125rem)] whitespace-nowrap" onClick={openCalender}>
            {formattedDate}
            <DateModeBadge dateMode={dateMode} />
          </h3>
          <div className="flex md:justify-end gap-6 md:w-full">
            <div className="flex items-center gap-1.5 flex-row text-white/80 overflow-hidden">
              <p ref={memberCountRef} className="text-sm inline-block">
                {displayCount}
              </p>
              <i className="fa-solid fa-users"></i>
            </div>
            <span
              className="cursor-pointer hover:text-white/80 text-[clamp(0.875rem,1vw+0.5rem,1.125rem)]"
              onClick={openCalender}
            >
              <i className="fa-solid fa-calendar-days"></i>
            </span>
            <Notifications
              key={`${toggleState}-${toggleMobileState}`}
              desktopTab={toggleState}
              mobileTab={toggleMobileState}
              tabId={2}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
        <div className="glass p-6 text-white flex flex-col h-auto md:col-span-1">
          <div className="flex justify-between items-center py-4">
            <h1 className="font-bold text-xl">Your Schemes</h1>
            <span
              className="text-2xl cursor-pointer"
              onClick={() => {
                addSchemeModal();
              }}
            >
              <i className="fa-solid fa-circle-plus"></i>
            </span>
          </div>

          <ul className="grow min-h-25 max-h-130 overflow-y-auto glass-scroll">
            {dash_schemes.map((item, idx) => (
              <li
                key={idx}
                className={`py-5 px-5 bg-white/30  border cursor-pointer hover:bg-white/40
              my-2 rounded-xl mr-1.5 ${schemeSelectedState === idx ? "border-3 border-white-500" : ""}`}
                onClick={() => schemeSelected(idx, item.scheme)}
              >
                <div className="flex justify-between items-center gap-3 flex-row md:flex-col lg:flex-row">
                  <div className="flex justify-between flex-col leading-5">
                    <h3 className="text-md font-bold">{item.scheme}</h3>
                    <p className="text-[11px] text-white/70">
                      R{item.monthly_contribution}/mo
                    </p>
                  </div>
                  <div className="flex gap-3 flex-end text-[11px] transition-transform">
                    <span
                      className="px-2 py-2 border rounded-lg inline-block hover:-translate-y-1"
                      onClick={() => editSchemeModal(item)}
                    >
                      <i className="fa-regular fa-pen-to-square"></i>
                    </span>
                    <span
                      className="px-2 py-2 border rounded-lg inline-block hover:-translate-y-1"
                      onClick={() => deleteSchemeModal(item.id)}
                    >
                      <i className="fa-solid fa-trash"></i>
                    </span>
                  </div>
                </div>
              </li>
            ))}
            {schemes.length === 0 && (
              <div>
                <p className="py-10 text-center opacity-50">No scheme found</p>
              </div>
            )}
          </ul>
        </div>

        <div className="glass p-6 text-white flex flex-col min-h-svh md:col-span-2">
          <div className="flex items-left flex-col gap-y-3">
            <h1 className="font-bold text-xl">
              Members of {selectedSchemeName}
            </h1>
            <div className="flex flex-col xl:flex-row gap-3 sm:w-full md:w-auto">
              <input
                className="py-2.5 px-2 border rounded-xl w-full focus:border-white 
              focus:outline-white"
                type="text"
                value={searchState}
                onChange={searchFunc}
                id="inputField"
                placeholder="Search Members..."
              />

              <div className="flex flex-row w-full border rounded-xl">
                <button
                  className="bg-white/30 px-2 py-2.5 w-full rounded-tl-xl rounded-bl-xl transition-all duration-300 ease-out
              cursor-pointer hover:bg-white/45 focus:bg-white focus:text-black/50 flex items-center justify-center gap-1.5 text-sm border-r border-r-white"
                  onClick={openAddMember}
                >
                  <i className="fa-solid fa-plus"></i>{" "}
                  <p className="text-left">Add Member</p>
                </button>
                <button
                  className="bg-white text-black/50 px-2 py-2.5 w-full rounded-tr-xl rounded-br-xl transition-all duration-300 ease-out
              cursor-pointer hover:bg-white/45 focus:bg-white/30 focus:text-white flex items-center justify-center gap-1.5 text-sm border-l border-l-black/50"
                  onClick={() => {
                    setIsInviteMember(!isInviteMember);
                  }}
                >
                  <i className="fa-solid fa-user-plus"></i>{" "}
                  <p className="text-left">Invite Member</p>
                </button>
              </div>
            </div>
          </div>

          <ul className="flex w-full mt-9 rounded-2xl">
            <div
              className="w-full h-full md:h-140 glass-scroll overflow-x-auto transition-color duration-300 rounded-xl z-1 pr-2"
              onScroll={scrollOnList}
            >
              <table className="w-full text-left border-collapse">
                <thead
                  className={`sticky top-0 ${txtListState ? "bg-white/98 [&_tr]:text-black/70" : "text-white"} w-full`}
                >
                  <tr className="border-b uppercase text-sm">
                    <th className="sticky top-0 py-4 px-2 rounded-tl-xl">
                      Name
                    </th>
                    <th className="sticky top-0 py-4 px-2 truncate max-w-50">
                      Total Paid
                    </th>
                    <th className="sticky top-0 py-4 px-2 text-center">
                      Status
                    </th>
                    <th className="sticky top-0 py-4 px-2 text-right rounded-tr-xl">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody id="membersList">
                  {filteredMembers.map((member, idx) => {
                    const currentStatus = getMemberStatus(
                      member,
                      schemes[schemeSelectedState],
                    );
                    const badgeStyle = getStatusBadgeClass(currentStatus);
                    return (
                      <tr
                        key={member.id || member.memberName}
                        className={`border-b hover:bg-white/30 transition-colors ${searchList}`}
                        id="memberRow"
                      >
                        <td
                          className="py-4 px-2 align-middle font-medium truncate hover:text-white/70 cursor-pointer"
                          onClick={() => paymentHistoryModal(member)}
                          name={"View Payment History"}
                        >
                          {idx + 1}. {member.memberName}
                        </td>
                        <td className="py-4 px-2 align-middle">
                          {member.transactions
                            ?.reduce(
                              (total, tx) => total + (Number(tx.amount) || 0),
                              0,
                            )
                            .toLocaleString("en-ZA", {
                              style: "currency",
                              currency: "ZAR",
                            })}
                        </td>
                        <td className="py-4 px-2 align-middle text-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full 
                          text-xs/3 font-medium text-center ${badgeStyle}`}
                          >
                            {currentStatus}
                          </span>
                        </td>
                        <td className="relative md:hidden py-4 px-2 align-middle text-right">
                          <span
                            className="px-2 py-2 mr-2 transition-transform inline-block hover:-translate-y-1 cursor-pointer"
                            onClick={() => {
                              toggleDotMenu(idx);
                            }}
                          >
                            <i className="fa-solid fa-ellipsis-vertical"></i>
                          </span>

                          {activeMenuIdx === idx && (
                            <div
                              className="md:hidden glass bg-white absolute -bottom-30 right-0 
                          py-2.5 px-5 text-sm text-left text-black/70 z-9
                          after:content-[''] after:absolute after:bottom-full after:right-5
                          after:border-8 after:border-transparent after:border-b-white"
                            >
                              <p
                                className="border-white-400 flex gap-2 align-center py-2"
                                onClick={() => editModal(member)}
                              >
                                <i className="fa-regular fa-pen-to-square"></i>{" "}
                                Edit
                              </p>
                              <hr />
                              <p
                                className="border-white-400 flex gap-2 align-center py-2"
                                onClick={() => deleteMember(member.id)}
                              >
                                <i className="fa-solid fa-trash"></i> Delete
                              </p>
                              <hr />
                              <p
                                className="border-white-400 flex gap-2 align-center py-2"
                                onClick={() => payingModal(member)}
                              >
                                <i className="fa-regular fa-credit-card"></i>{" "}
                                Pay
                              </p>
                            </div>
                          )}
                        </td>
                        <td className="hidden md:block py-4 px-2 align-middle text-right">
                          <span
                            className="px-2 py-2 mr-2  transition-transform inline-block hover:-translate-y-1 cursor-pointer"
                            onClick={() => editModal(member)}
                          >
                            <i className="fa-regular fa-pen-to-square"></i>
                          </span>
                          <span
                            className="px-2 py-2 mr-2 transition-transform inline-block hover:-translate-y-1 cursor-pointer"
                            onClick={() => deleteMember(member.id)}
                          >
                            <i className="fa-solid fa-trash"></i>
                          </span>
                          <button
                            className="px-3 py-2 mr-2 transition-transform inline-block hover:-translate-y-1
                        bg-white text-black text-xs rounded-xl cursor-pointer"
                            onClick={() => payingModal(member)}
                          >
                            Pay
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredMembers.length === 0 && (
                    <tr>
                      <td colSpan="4" className="py-10 text-center opacity-50">
                        No members found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </ul>
        </div>
        <div
          className="footer md:col-span-3 flex grow flex-col sm:flex-row 
        justify-center items-center py-5 px-6 glass text-white mt-8"
        >
          <p>All rights reserved &copy; 2026 </p>
        </div>
      </div>

      {isAddMember && (
        <div
          className="fixed z-9 top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 
        bg-black/50 h-screen w-screen"
        >
          <div
            className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2
           w-75 md:w-185 h-auto border-none! glass px-3 py-5 bg-white/30 backdrop-blur-md z-9999"
          >
            <div className="flex justify-between align-center w-full text-white">
              <h1 className="text-2xl">Add Member</h1>
              <p
                className="font-bold text-2xl cursor-pointer"
                onClick={openAddMember}
              >
                &times;
              </p>
            </div>
            <div
              className="flex justify-between align-center w-full text-white mt-10
            text-sm"
            >
              <h3 className="text-white">Name</h3>
              <p
                className="cursor-pointer text-xs align-center hover:text-white/75"
                onClick={() => {
                  addMore();
                }}
              >
                <i className="fa-solid fa-plus"></i> Add More
              </p>
            </div>

            <ul
              className="max-h-60 overflow-y-auto glass-scroll pr-3"
              id="AddMoreMembers"
            >
              <input
                className="border-white mt-3 border rounded-xl p-3 w-full focus:border-white member-name-input
              focus:outline-white text-white"
                type="text"
                placeholder="Enter Member Name"
                onChange={handleInputChange}
                value={newMember}
              />
            </ul>

            <SavingButton
              className="w-full py-3 rounded-xl text-white mt-6 bg-white/40 cursor-pointer
            hover:bg-white/30"
              loading={isSavingMembers}
              onClick={saveMember}
            >
              Save
            </SavingButton>
          </div>
        </div>
      )}

      {isInviteMember && (
        <div
          className="fixed z-9 top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 
        bg-black/50 h-screen w-screen"
        >
          <div
            className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2
           w-75 md:w-185 h-auto border-none! glass px-3 py-5 bg-white/30 backdrop-blur-md z-9999"
          >
            <div className="flex justify-between align-center w-full text-white">
              <h1 className="text-2xl">Invite Member</h1>
              <p
                className="font-bold text-2xl cursor-pointer"
                onClick={() => {
                  setIsInviteMember(!isInviteMember);
                }}
              >
                &times;
              </p>
            </div>

            <h1 className="text-white text-[clamp(24px,5vw,36px)] p-4 text-center">
              Coming Soon.
            </h1>

            <button
              disabled
              className="w-full py-3 rounded-xl text-white/40 mt-6 bg-white/10 cursor-not-allowed opacity-60"
            >
              Invite
            </button>
          </div>
        </div>
      )}

      {isDeleteMember && (
        <div
          className="fixed z-9 top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 
        bg-black/50 h-screen w-screen"
        >
          <div
            className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2
           w-75 md:w-185 h-auto border-none! glass px-3 py-5 bg-white/30 backdrop-blur-md z-9999"
          >
            <h1 className="text-white text-2xl mb-4">Delete Member?</h1>

            <h1 className="text-white/90 text-md">
              Are you sure you want to delete this member and all their history?
              This cannot be undone.
            </h1>
            <div className="flex justify-between align-center gap-4">
              <button
                className="w-full py-3 rounded-xl text-white mt-6 bg-white/40 cursor-pointer
            hover:bg-white/30"
                onClick={() => {
                  setIsDeleteMember(false);
                  setDeleteTargetIndex(null);
                }}
              >
                No
              </button>
              <SavingButton
                className="w-full py-3 rounded-xl text-white mt-6 bg-red-500 cursor-pointer
            hover:bg-red-400"
                loading={isDeletingMember}
                onClick={() => {
                  removeMember();
                }}
              >
                Yes
              </SavingButton>
            </div>
          </div>
        </div>
      )}

      {isDeleteScheme && (
        <div
          className="fixed z-9 top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 
        bg-black/50 h-screen w-screen"
        >
          <div
            className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2
           w-75 md:w-185 h-auto border-none! glass px-3 py-5 bg-white/30 backdrop-blur-md z-9999"
          >
            <h1 className="text-white text-2xl mb-4">Delete Scheme?</h1>

            <h1 className="text-white/90 text-md">
              This permanently removes the scheme record. Related member or
              expense records are not deleted.
            </h1>
            <div className="flex justify-between align-center gap-4">
              <button
                className="w-full py-3 rounded-xl text-white mt-6 bg-white/40 cursor-pointer
            hover:bg-white/30"
                onClick={() => {
                  setIsDeleteScheme(false);
                  setDeleteSchemeTargetId(null);
                }}
              >
                No
              </button>
              <SavingButton
                className="w-full py-3 rounded-xl text-white mt-6 bg-red-500 cursor-pointer
            hover:bg-red-400"
                loading={isDeletingScheme}
                onClick={removeScheme}
              >
                Yes
              </SavingButton>
            </div>
          </div>
        </div>
      )}
      {isDeletePaymentHist && (
        <div
          className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 
        bg-black/50 h-screen w-screen z-100"
        >
          <div
            className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2
           w-75 md:w-185 h-auto border-none! glass px-3 py-5 bg-white/30 backdrop-blur-md z-9999"
          >
            <h1 className="text-white text-2xl mb-4">Remove Payment?</h1>

            <h1 className="text-white/90 text-md">
              Are you sure you want to remove this payment record?
            </h1>
            <div className="flex justify-between align-center gap-4">
              <button
                className="w-full py-3 rounded-xl text-white mt-6 bg-white/40 cursor-pointer
            hover:bg-white/30"
                onClick={() => {
                  setIsDeletePaymentHist(false);
                }}
              >
                No
              </button>
              <button
                className="w-full py-3 rounded-xl text-white mt-6 bg-red-500 cursor-pointer
            hover:bg-red-400"
                onClick={() => {
                  removePaymentHistory();
                }}
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}

      {isEditMember && (
        <div
          className="fixed z-9 top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 
          bg-black/50 h-screen w-screen"
        >
          <div
            className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2
          w-75 md:w-185 h-auto border-none! glass px-3 py-5 bg-white/30 backdrop-blur-md z-9999"
          >
            <div className="flex justify-between align-center w-full text-white">
              <h1 className="text-2xl">Edit Member</h1>
              <p
                className="font-bold text-2xl cursor-pointer"
                onClick={() => setIsEditMember(false)}
              >
                &times;
              </p>
            </div>
            <div
              className="flex start align-center w-full text-white mt-6
          text-sm"
            >
              <h3 className="text-white">Name</h3>
            </div>

            <div
              className="max-h-60 overflow-y-auto no-scrollbar"
              id="AddMoreMembers"
            >
              <input
                className="border-white mt-3 border rounded-xl p-3 w-full focus:border-white 
        focus:outline-white text-white"
                type="text"
                value={editMember}
                onChange={handleInputChangeEdit}
              />
            </div>
            <div
              className="flex start align-center w-full text-white mt-5
      text-sm"
            >
              <h3 className="text-white">Monthly Contribution</h3>
            </div>

            <div
              className="max-h-60 overflow-y-auto no-scrollbar"
              id="AddMoreMembers-Contribution"
            >
              {/* Added state binding to your monthly contribution input */}
              <input
                className="border-white mt-3 border rounded-xl p-3 w-full focus:border-white focus:outline-white text-white"
                type="number"
                min="0"
                step="0.01"
                value={editMemberContribution}
                onChange={(event) =>
                  setEditMemberContribution(
                    Math.max(0, Number(event.target.value) || 0),
                  )
                }
                placeholder="0.00"
              />
            </div>

            <SavingButton
              className="w-full py-3 rounded-xl text-white mt-6 bg-white/40 cursor-pointer hover:bg-white/30"
              loading={isUpdatingMember}
              onClick={async () => {
                if (editingId == null) return;
                setIsUpdatingMember(true);
                await updateMember(editingId, {
                  memberName: editMember,
                  monthlyContribution: editMemberContribution,
                });
                setIsUpdatingMember(false);
              }}
            >
              Save
            </SavingButton>
          </div>
        </div>
      )}

      {isEditScheme && (
        <div
          className="fixed z-9 top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 
        bg-black/50 h-screen w-screen"
        >
          <div
            className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2
           w-75 md:w-185 h-auto border-none! glass px-3 py-5 bg-white/30 backdrop-blur-md z-9999"
          >
            <div className="flex justify-between align-center w-full text-white mb-4">
              <h1 className="text-2xl">Edit Scheme</h1>
              <p
                className="font-bold text-2xl cursor-pointer"
                onClick={() => setIsEditScheme(false)}
              >
                &times;
              </p>
            </div>

            <div className="mb-2 text-xs">
              <h4 className="text-white/85">Scheme Name</h4>
              <input
                className="border-white mt-1 border w-full rounded-xl p-3 focus:border-white 
              focus:outline-white text-white"
                required
                placeholder={`e.g. Social Club ${new Date().getFullYear()}`}
                type="text"
                disabled
                onChange={handleSchemeInputChangeEdit}
                value={editSchemeName}
              />
            </div>
            <div className="mb-2 text-xs">
              <h4 className="text-white/85">Default Monthly Contribution</h4>
              <input
                className="border-white mt-1 border w-full rounded-xl p-3 focus:border-white 
              focus:outline-white text-white "
                required
                type="text"
                placeholder="R 0,00"
                onChange={handleAmountInputChangeEdit}
                value={editSchemeAmount
                  .toLocaleString("en-ZA", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                  .replace(".", ",")}
              />
              <p className="text-white/60 text-[9px] w-full mt-3 mb-6">
                This is the default amount you expect from each member every
                month.
              </p>
            </div>

            <div className="mb-3">
              <label className="block text-xs font-bold uppercase text-white/60 mb-1">
                Starting Balance (Optional)
              </label>
              <div className="flex mb-2">
                <span
                  className="flex items-center px-3 bg-white/60 border border-r-0 
                border-gray-300 rounded-l-lg text-white"
                >
                  <i className="fas fa-coins"></i>
                </span>
                <input
                  type="text"
                  id="editSchemeStartingBalance"
                  className="w-full px-4 py-2 border border-gray-300 rounded-r-lg 
                  text-white focus:outline-none focus:border-white"
                  placeholder="R 0,00"
                  value={`${editSchemeStartingBal.toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(".", ",")}`}
                  onChange={handleStartingBalInputChangeEdit}
                />
              </div>

              <div className="flex">
                <span
                  className="flex items-center px-3 bg-white/60 border border-r-0 
                border-gray-300 rounded-l-lg text-sm text-white"
                >
                  As Of
                </span>
                <select
                  id="editSchemeSBMonth"
                  value={editSchemeDate}
                  onChange={handleDateInputChangeEdit}
                  className="flex-1 bg-transparent px-3 py-2 text-white text-xs border border-white/60 focus:outline-none focus:border-white scheme-dark"
                >
                  {[
                    "January",
                    "February",
                    "March",
                    "April",
                    "May",
                    "June",
                    "July",
                    "August",
                    "September",
                    "October",
                    "November",
                    "December",
                  ].map((month, index) => (
                    <option key={index} value={index} className="text-black">
                      {month}
                    </option>
                  ))}
                </select>

                <select
                  id="editSchemeSBYear"
                  value={editSchemeYear}
                  onChange={handleYearInputChangeEdit}
                  className="w-25 bg-transparent px-3 py-2 text-white border 
                  border-l-0 border-white/60 rounded-r-lg text-xs
                  focus:outline-none focus:border-white scheme-dark"
                >
                  {Array.from(
                    { length: 2027 - 2006 + 1 },
                    (_, index) => 2006 + index,
                  ).map((year) => (
                    <option key={year} value={year} className="text-black">
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              <small className="block mt-2 text-[9px] text-white/60 leading-normal">
                If you have existing funds from before using this app, enter the
                total here and select the month/year it applies to.
              </small>

              <SavingButton
                className="w-full py-3 rounded-xl text-white mt-6 bg-white/40 cursor-pointer
            hover:bg-white/30"
                loading={isUpdatingScheme}
                onClick={saveEditedScheme}
              >
                Save Scheme
              </SavingButton>
            </div>
          </div>
        </div>
      )}

      {isPaying && (
        <div className="fixed z-9 top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 bg-black/50 h-screen w-screen">
          <div className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 w-75 md:w-185 h-auto border-none! glass px-3 py-5 bg-white/30 backdrop-blur-md z-9999">
            <div className="flex justify-between align-center w-full text-white">
              <h1 className="text-2xl">Record Payment</h1>
              <p
                className="font-bold text-2xl cursor-pointer"
                onClick={() => setIsPaying(false)}
              >
                &times;
              </p>
            </div>

            <div className="Username w-full bg-white/20 border border-white rounded-2xl mt-3 mb-6">
              <h2 className="p-2 text-white">{payingMember}</h2>
            </div>

            <div className="flex justify-between flex-col md:flex-row gap-4 align-center mb-2 text-xs">
              <div className="flex flex-col w-full">
                <h4 className="text-white/85">Amount (R)</h4>
                <input
                  className="border-white mt-1 border rounded-xl p-3 focus:outline-none text-white"
                  placeholder={` ${schemes[schemeSelectedState]?.monthlyContribution.toLocaleString("en-ZA", { style: "currency", currency: "ZAR" }) || 0}`}
                  id="payAmount"
                  required
                  type="text"
                  onChange={handleExpenseAmountInputChange}
                  value={newPaymentValue
                    .toLocaleString("en-ZA", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                    .replace(".", ",")}
                />
              </div>
              <div className="flex flex-col w-full">
                <h4 className="text-white/85">Date</h4>
                <input
                  className="border-white mt-1 border w-full rounded-xl p-3 bg-transparent text-white focus:outline-none"
                  type="date"
                  id="payDate"
                  defaultValue={new Date().toISOString().split("T")[0]} // Defaults to today
                />
              </div>
            </div>

            <div className="my-3 text-xs">
              <h4 className="text-white/85">Payment Method</h4>
              <select
                id="payMethod"
                className="p-3 border border-white rounded-xl w-full text-white mt-1 bg-black/40"
              >
                <option>Cash</option>
                <option>EFT</option>
                <option>Mobile Money</option>
                <option>Direct Deposit</option>
                <option>Other</option>
              </select>
            </div>

            <SavingButton
              className="w-full py-3 rounded-xl text-white mt-6 bg-white/40 cursor-pointer hover:bg-white/30"
              loading={paymentSaving}
              onClick={async () => {
                const amount = newPaymentValue;
                const method = document.getElementById("payMethod").value;
                const date = document.getElementById("payDate").value;

                if (amount > 0) {
                  const saved = await handleConfirmPayment(
                    amount,
                    method,
                    date,
                    payingMemberId,
                  );
                  if (saved) {
                    setPaymentMethod(method);
                    setNewPaymentValue("");
                    setIsPaying(false);
                  }
                } else {
                  alert("Please enter a valid amount");
                }
              }}
            >
              Save Payment
            </SavingButton>
          </div>
        </div>
      )}

      {isEditPaymentHist && (
        <div
          className="fixed z-100 top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 
        bg-black/50 h-screen w-screen"
        >
          <div
            className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2
           w-75 md:w-185 h-auto border-none! glass px-3 py-5 bg-white/30 backdrop-blur-md z-9999"
          >
            <div className="flex justify-between align-center w-full text-white">
              <h1 className="text-2xl">Record Payment</h1>
              <p
                className="font-bold text-2xl cursor-pointer"
                onClick={() => setIsEditPaymentHist(false)}
              >
                &times;
              </p>
            </div>

            <div className="Username w-full bg-white/20 border border-white rounded-2xl mt-3 mb-6">
              <h2 className="p-2 text-white">Sam</h2>
            </div>
            <div className="flex justify-between flex-col md:flex-row gap-4 align-center mb-2 text-xs">
              <div className="flex flex-col w-full">
                <h4 className="text-white/85">Amount (R) </h4>
                <input
                  className="border-white mt-1 border rounded-xl p-3 focus:border-white 
              focus:outline-white text-white"
                  placeholder="R "
                  type="number"
                  name="payAmount"
                />
              </div>
              <div className="flex flex-col w-full">
                <h4 className="text-white/85">Date </h4>
                <input
                  className="border-white mt-1 border w-full rounded-xl p-3 bg-transparent text-white focus:border-white focus:outline-none scheme-dark"
                  type="date"
                  name="payDate"
                />
              </div>
            </div>
            <div className="my-3 text-xs">
              <h4 className="text-white/85">Payment Method</h4>
              <select
                className="p-2 border border-white rounded-xl w-full focus:border-white 
              focus:outline-white text-white mt-1 bg-black/40"
              >
                <option>Cash</option>
                <option>EFT</option>
                <option>Mobile Money</option>
                <option>Direct Deposit</option>
                <option>Other</option>
              </select>
            </div>

            <button
              className="w-full py-3 rounded-xl text-white mt-6 bg-white/40 cursor-pointer
            hover:bg-white/30"
              onClick={() => {
                setIsEditPaymentHist(false);
              }}
            >
              Save
            </button>
          </div>
        </div>
      )}

      {isAddSchemeModal && (
        <div className="fixed z-9 top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 bg-black/50 h-screen w-screen">
          <div className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 w-75 md:w-185 h-auto border-none! glass px-3 py-5 bg-white/30 backdrop-blur-md z-9999">
            {/* Header */}
            <div className="flex justify-between align-center w-full text-white mb-4">
              <h1 className="text-2xl">New Scheme</h1>
              <p
                className="font-bold text-2xl cursor-pointer"
                onClick={() => setAddSchemeModal(false)}
              >
                &times;
              </p>
            </div>

            {/* Scheme Name Input */}
            <div className="mb-2 text-xs">
              <h4 className="text-white/85">Scheme Name</h4>
              <input
                className="border-white mt-1 border w-full rounded-xl p-3 focus:border-white focus:outline-white text-white"
                required
                placeholder={`e.g. Social Club ${new Date().getFullYear()}`}
                type="text"
                onChange={handleSchemeNameInputChange}
                value={newScheme}
              />
            </div>

            {/* Default Contribution Input */}
            <div className="mb-2 text-xs">
              <h4 className="text-white/85">Default Monthly Contribution</h4>
              <input
                className="border-white mt-1 border w-full rounded-xl p-3 focus:border-white focus:outline-white text-white "
                required
                type="text"
                placeholder="R 0,00"
                onChange={handleSchemeAmountInputChange}
                value={newSchemeAmount
                  .toLocaleString("en-ZA", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                  .replace(".", ",")}
              />
              <p className="text-white/60 text-[9px] w-full mt-3 mb-6">
                This is the default amount you expect from each member every
                month.
              </p>
            </div>

            {/* Starting Balance Section */}
            <div className="mb-3">
              <label className="block text-xs font-bold uppercase text-white/60 mb-1">
                Starting Balance (Optional)
              </label>
              <div className="flex mb-2">
                <span className="flex items-center px-3 bg-white/60 border border-r-0 border-gray-300 rounded-l-lg text-white">
                  <i className="fas fa-coins"></i>
                </span>
                <input
                  type="text"
                  id="editSchemeStartingBalance"
                  className="w-full px-4 py-2 border border-gray-300 rounded-r-lg text-white focus:outline-none focus:border-white"
                  placeholder="R 0,00"
                  onChange={handleSchemeStartingBalInputChange}
                  value={newSchemeStartingBal
                    .toLocaleString("en-ZA", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                    .replace(".", ",")}
                />
              </div>

              {/* Date Selection Dropdowns */}
              <div className="flex">
                <span className="flex items-center px-3 bg-white/60 border border-r-0 border-gray-300 rounded-l-lg text-sm text-white">
                  As Of
                </span>

                {/* Month Select */}
                <select
                  id="editSchemeSBMonth"
                  onChange={handleSchemeDateInputChange}
                  value={newSchemeDate}
                  className="flex-1 bg-transparent px-3 py-2 text-white text-xs border border-white/60 focus:outline-none focus:border-white scheme-dark"
                >
                  {[
                    "January",
                    "February",
                    "March",
                    "April",
                    "May",
                    "June",
                    "July",
                    "August",
                    "September",
                    "October",
                    "November",
                    "December",
                  ].map((month, index) => (
                    <option key={index} value={index} className="text-black">
                      {month}
                    </option>
                  ))}
                </select>

                {/* Year Select */}
                <select
                  id="editSchemeSBYear"
                  onChange={handleSchemeYearInputChange}
                  value={newSchemeYear}
                  className="w-25 bg-transparent px-3 py-2 text-white border border-l-0 border-white/60 rounded-r-lg text-xs focus:outline-none focus:border-white scheme-dark"
                >
                  {Array.from(
                    { length: 2027 - 2006 + 1 },
                    (_, index) => 2006 + index,
                  ).map((year) => (
                    <option key={year} value={year} className="text-black">
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              <small className="block mt-2 text-[9px] text-white/60 leading-normal">
                If you have existing funds from before using this app, enter the
                total here and select the month/year it applies to.
              </small>

              {/* Save Button */}
              <SavingButton
                className="w-full py-3 rounded-xl text-white mt-6 bg-white/40 cursor-pointer hover:bg-white/30"
                loading={schemeLoadBtn}
                onClick={saveScheme}
              >
                Save
              </SavingButton>
            </div>
          </div>
        </div>
      )}

      {(isPaymentHistoryModal || insightsMemberToOpen) &&
        createPortal(
          <div className="fixed z-9 top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 bg-black/50 h-screen w-screen">
          <div className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 w-75 md:w-185 h-auto border-none! glass px-3 py-5 bg-white/30 backdrop-blur-md z-9999">
            <div className="flex justify-between align-center w-full text-white mb-4">
              <h1 className="text-2xl">
                {insightsMemberToOpen?.memberName ??
                  insightsMemberToOpen?.user_name ??
                  member}
              </h1>
              <p
                className="font-bold text-2xl cursor-pointer"
                onClick={() => {
                  setPaymentHistoryModal(false);
                  setInsightsMemberToOpen(null);
                }}
              >
                &times;
              </p>
            </div>

            <div className="flex w-full gap-3 flex-col md:flex-row pb-4">
              <div className="flex align-center justify-around">
                <span className="flex items-center px-3 bg-white/60 border border-r-0 border-gray-300 rounded-l-xl text-white">
                  <i className="fa-solid fa-magnifying-glass"></i>
                </span>
                <input
                  className="border w-full md:w-50 border-gray-300 rounded-r-xl p-3 focus:border-white border-l-0 focus:outline-white text-white"
                  type="text"
                  placeholder="Search History..."
                  onChange={(e) => setSearchHistory(e.target.value)}
                />
              </div>
              <button className="bg-green-900 text-white text-md hover:bg-green-800 border-none outline-none px-8 py-3 py-auto rounded-xl cursor-pointer w-full md:w-auto">
                <i className="fa-solid fa-file-csv"></i>
                <span className="ml-2">CSV</span>
              </button>
              <button
                className="bg-red-900 text-white text-md hover:bg-red-800 border-none outline-none px-8 py-3 py-auto rounded-xl cursor-pointer w-full md:w-auto"
                onClick={() => pdfGenerator(accordionData)}
              >
                <i className="fa-solid fa-file-pdf"></i>
                <span className="ml-2">PDF Statement</span>
              </button>
            </div>

            <div className="max-h-100 overflow-y-auto pr-2 glass-scroll">
              {(() => {
                const memberHistory = accordionData.filter(
                  (item) =>
                    String(item.userId) ===
                    String(insightsMemberToOpen?.id ?? payingMemberId),
                );

                const hasTransactions = memberHistory.some(
                  (item) => item.yearHistory && item.yearHistory.length > 0,
                );

                // No history at all for this member
                if (!hasTransactions) {
                  return (
                    <div className="flex flex-col items-center justify-center py-16 text-white/50">
                      <i className="fa-solid fa-clock-rotate-left text-5xl mb-4"></i>

                      <p className="text-lg font-medium">
                        Transaction not found
                      </p>
                    </div>
                  );
                }

                return memberHistory.map((item, index) => {
                    const query = searchHistory.toLowerCase().trim();
                    const isOpen = openIndex === index;

                    // Filter rows based on search
                    const visibleRows = (item.yearHistory || []).filter((h) => {
                      if (query === "") {
                        return true;
                      }

                      const month = h.date
                        ? new Date(h.date)
                            .toLocaleString("default", {
                              month: "long",
                            })
                            .toLowerCase()
                        : "";

                      const amount = (h.amount || "")
                        .toString()
                        .replace(/[\s,.]/g, "");

                      const details = (h.details || "").toLowerCase();

                      return (
                        month.includes(query) ||
                        amount.includes(query) ||
                        details.includes(query) ||
                        (h.date || "").includes(query)
                      );
                    });

                    // If searching and nothing matches
                    if (query !== "" && visibleRows.length === 0) {
                      return null;
                    }

                    return (
                      <div key={item.year} className="mb-2">
                        <button
                          onClick={() =>
                            setOpenIndex(openIndex === index ? null : index)
                          }
                          className="histAccordian flex justify-between items-center text-white bg-white/40 w-full px-5 py-6 my-1.5 rounded-xl transition-all duration-200 hover:bg-white/50 focus:border cursor-pointer"
                        >
                          <h1 className="flex items-center">
                            <i className="fa-solid fa-calendar-check"></i>

                            <span className="ml-2 font-semibold">
                              {item.year}
                            </span>
                          </h1>

                          <div
                            className={`transition-transform duration-300 ${
                              isOpen ? "rotate-180" : "rotate-0"
                            }`}
                          >
                            <i className="fa-solid fa-chevron-down"></i>
                          </div>
                        </button>

                        <div
                          className={`grid transition-all duration-300 ease-in-out bg-white/10 rounded-xl px-5 overflow-hidden ${
                            isOpen
                              ? "grid-rows-[1fr] py-4 my-1 opacity-100"
                              : "grid-rows-[0fr] py-0 my-0 opacity-0"
                          }`}
                        >
                          <div className="overflow-hidden text-white/90 text-sm">
                            {/* DESKTOP TABLE */}
                            <div className="hidden md:block overflow-x-auto rounded-lg border border-gray-200 shadow-sm mt-2">
                              <table className="min-w-full divide-y divide-gray-200 bg-white text-left text-sm text-gray-500">
                                <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-700">
                                  <tr>
                                    <th className="px-6 py-3">Date</th>

                                    <th className="px-6 py-3">Month</th>

                                    <th className="px-6 py-3">Amount</th>

                                    <th className="px-6 py-3">Details</th>

                                    <th className="px-6 py-3">Action</th>
                                  </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-200">
                                  {visibleRows.length > 0 ? (
                                    visibleRows.map((h, i) => (
                                      <tr
                                        key={h.id ?? i}
                                        className="hover:bg-gray-50 text-gray-900"
                                      >
                                        <td className="px-6 py-4">
                                          {h.date || "-"}
                                        </td>

                                        <td className="px-6 py-4">
                                          {h.date
                                            ? new Date(h.date).toLocaleString(
                                                "default",
                                                {
                                                  month: "long",
                                                },
                                              )
                                            : "-"}
                                        </td>

                                        <td className="px-6 py-4 font-semibold">
                                          {Number(h.amount).toLocaleString(
                                            "en-ZA",
                                            {
                                              style: "currency",
                                              currency: "ZAR",
                                            },
                                          )}
                                        </td>

                                        <td className="px-6 py-4">
                                          {h.details && (
                                            <i className="fa-solid fa-money-bill-wave mr-2"></i>
                                          )}

                                          {h.details || "-"}
                                        </td>

                                        <td className="px-6 py-4">
                                          <div className="flex gap-2 text-gray-500">
                                            <span
                                              onClick={() =>
                                                setIsEditPaymentHist(true)
                                              }
                                              className="cursor-pointer hover:-translate-y-1 transition-transform border px-2 py-1 rounded-lg"
                                            >
                                              <i className="fa-regular fa-pen-to-square"></i>
                                            </span>

                                            <span
                                              onClick={() =>
                                                setIsDeletePaymentHist(true)
                                              }
                                              className="cursor-pointer hover:-translate-y-1 transition-transform border px-2 py-1 rounded-lg"
                                            >
                                              <i className="fa-solid fa-trash"></i>
                                            </span>
                                          </div>
                                        </td>
                                      </tr>
                                    ))
                                  ) : (
                                    <tr>
                                      <td
                                        colSpan={5}
                                        className="py-10 text-center text-gray-400"
                                      >
                                        No matching records found.
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>

                            {/* MOBILE CARDS */}
                            <div className="block md:hidden space-y-4 mt-2 mb-2">
                              {visibleRows.length > 0 ? (
                                visibleRows.map((h, i) => (
                                  <div
                                    key={h.id ?? i}
                                    className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm text-gray-600 space-y-2"
                                  >
                                    <div className="flex justify-between border-b pb-2">
                                      <span className="font-semibold text-gray-900">
                                        {h.date || "-"}
                                      </span>

                                      <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                                        Date
                                      </span>
                                    </div>

                                    <div className="flex justify-between">
                                      <span>Month:</span>

                                      <span className="text-gray-900 font-medium">
                                        {h.date
                                          ? new Date(h.date).toLocaleString(
                                              "default",
                                              {
                                                month: "long",
                                              },
                                            )
                                          : "-"}
                                      </span>
                                    </div>

                                    <div className="flex justify-between">
                                      <span>Amount:</span>

                                      <span className="text-gray-900 font-semibold">
                                        {Number(h.amount).toLocaleString(
                                          "en-ZA",
                                          {
                                            style: "currency",
                                            currency: "ZAR",
                                          },
                                        )}
                                      </span>
                                    </div>

                                    <div className="flex justify-between border-t pt-2">
                                      <span>Details:</span>

                                      <span className="text-gray-900">
                                        {h.details && (
                                          <i className="fa-solid fa-money-bill-wave mr-2"></i>
                                        )}

                                        {h.details || "-"}
                                      </span>
                                    </div>

                                    <div className="flex justify-end gap-3 pt-3">
                                      <span
                                        onClick={() =>
                                          setIsEditPaymentHist(true)
                                        }
                                        className="px-3 py-1 border rounded-lg hover:-translate-y-1 transition-transform cursor-pointer text-gray-500"
                                      >
                                        <i className="fa-regular fa-pen-to-square"></i>
                                      </span>

                                      <span
                                        onClick={() =>
                                          setIsDeletePaymentHist(true)
                                        }
                                        className="px-3 py-1 border rounded-lg hover:-translate-y-1 transition-transform cursor-pointer text-gray-500"
                                      >
                                        <i className="fa-solid fa-trash"></i>
                                      </span>
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <div className="py-8 text-center bg-white rounded-lg text-gray-500 shadow-sm">
                                  No matching records found.
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  });
              })()}
            </div>
          </div>
          </div>,
          document.body,
        )}

      {showPdf && (
        <div
          className="fixed z-9 top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 
        bg-black/50 h-screen w-screen"
        >
          <div
            className="fixed top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2
           w-full md:w-[90%] h-[90%] border-none! glass px-3 py-5 bg-white/30 backdrop-blur-md z-9999"
          >
            <div className="flex justify-between items-center w-full text-white font-bold transition-all duration-300">
              <h1 className="text-xl">PDF Viewer</h1>
              <div
                className="text-xl hover:bg-white/30 p-2 text-center rounded cursor-pointer"
                onClick={() => setShowPdf(false)}
              >
                &times;
              </div>
            </div>
            <div className="h-[90%] " style={{ marginTop: "20px" }}>
              <MemberAccountStatement
                PDFdata={PDFdata}
                PDFMemberdata={PDFMemberdata}
                selectedSchemeName={selectedSchemeName}
                schemes={schemes}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SchemeMembers;

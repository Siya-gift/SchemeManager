import "./App.css";
import {
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
  useMemo,
} from "react";
import Lenis from "lenis";
import toast, { Toaster } from "react-hot-toast";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { Draggable } from "gsap/Draggable";
import { CustomEase } from "gsap/CustomEase";
import crustBg from "./images/bg.png";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

//tabs
import Profile from "./components/Profile.jsx";
import Dashboard from "./components/Dashboard.jsx";
import Overlayer from "./components/Overlayer.jsx";
import SchemeMembers from "./components/SchemeMembers.jsx";
import Expenses from "./components/Expenses.jsx";
import Insights from "./components/Insights.jsx";
import ActivityHistory from "./components/ActivityHistory.jsx";
import Settings from "./components/Settings.jsx";
import System from "./components/System.jsx";
import HomePage from "./components/HomePage.jsx";
import UpdatePassword from "./components/UpdatePassword.jsx";
import Privacy from "./components/Privacy.jsx";
import Terms_and_Conditions from "./components/Terms_and_Conditions.jsx";
import Pricing from "./components/Pricing.jsx";
import Help from "./components/Help.jsx";
import Faq from "./components/Faq.jsx";
import About_us from "./components/About_us.jsx";
import Payments from "./components/Payments.jsx";
import Checkout from "./components/Checkout.jsx";
import Confirm_Email from "./components/Confirm_Email.jsx";

//components
import SideBar from "./components/SideBar.jsx";
import MobileNav from "./components/MobileNav.jsx";
import MobileMenu from "./components/MobileMenu.jsx";
import HomeMobileMenu from "./components/HomeMobileMenu.jsx";
import Signup from "./components/Signup.jsx";
import Signin from "./components/Signin.jsx";
import { supabase } from "./lib/supabaseClient.js";
import {
  completeEmailSignup,
  schemeSelected as selectScheme,
} from "./lib/completeEmailSignup.js";
import { useLocalStorage } from "./components/LocalStorage.jsx";
import {
  toLocalDateInputValue,
  toLocalDateTimestamp,
} from "./lib/dateTime.js";
import { getContributionDueDates } from "./lib/contributionSchedule.js";

// gsap
gsap.registerPlugin(Draggable);
gsap.registerPlugin(CustomEase);

const getDatabaseRowId = (row) =>
  row.id ??
  [
    row.member_id,
    row.trans_user_id,
    row.created_at,
    row.trans_description ?? row.description,
    row.amount,
    row.method ?? row.type,
  ].join("|");

const getActivityTimestamp = (transaction) => {
  const dateValues = [
    transaction.createdAt,
    transaction.occuredPeriod,
    transaction.joinedDate,
    transaction.date,
  ];

  for (const value of dateValues) {
    if (value == null || value === "") continue;
    const timestamp = new Date(value).getTime();
    if (!Number.isNaN(timestamp)) return timestamp;
  }

  return 0;
};

const mapSchemeExpense = (row) => {
  const createdAt = String(row.created_at ?? "");
  const date = toLocalDateInputValue(createdAt);
  const databaseId = getDatabaseRowId(row);

  return {
    id: databaseId,
    databaseId,
    description: row.description,
    type: row.type,
    category: row.category,
    date,
    month:
      row.month ||
      (createdAt
        ? new Date(createdAt).toLocaleString("default", { month: "long" })
        : ""),
    amount: Number(row.amount),
    schemeName: row.scheme,
  };
};

const getPaymentDetails = (description = "") => {
  const currentFormat = description.match(
    /^Payment from "(.*)" scheme name: (.*)$/,
  );
  if (currentFormat) {
    return {
      memberName: currentFormat[1],
      transactionScheme: currentFormat[2],
    };
  }

  const previousFormat = description.match(/^Payment - (.*) - (.*)$/);
  if (previousFormat) {
    return {
      memberName: previousFormat[1],
      transactionScheme: previousFormat[2],
    };
  }

  return { memberName: description, transactionScheme: "" };
};

const mapSchemePayment = (row) => {
  const createdAt = String(row.created_at ?? "");
  const date = new Date(createdAt);
  const paymentDetails = getPaymentDetails(row.trans_description ?? "");
  const databaseId = getDatabaseRowId(row);
  const validDate = !Number.isNaN(date.getTime());

  return {
    id: databaseId,
    databaseId,
    sourceTable: "schemes_transactions",
    memberId: row.member_id,
    transUserId: row.trans_user_id,
    occuredPeriod: validDate
      ? date.toLocaleString("en-US", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        })
      : createdAt,
    memberName: paymentDetails.memberName,
    transactionScheme: paymentDetails.transactionScheme,
    date: validDate
      ? date.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : createdAt,
    description: "Payment",
    amount: Number(row.amount).toLocaleString("en-ZA", {
      style: "currency",
      currency: "ZAR",
    }),
    method: row.method ?? "",
    joinedDate: createdAt,
    createdAt,
  };
};

const mapExpenseActivity = (row) => {
  const expense = mapSchemeExpense(row);
  const createdAt = String(row.created_at ?? "");
  const date = new Date(createdAt);
  const validDate = !Number.isNaN(date.getTime());

  return {
    id: expense.databaseId,
    databaseId: expense.databaseId,
    sourceTable: "schemes_expenses",
    memberId: row.member_id,
    occuredPeriod: validDate
      ? date.toLocaleString("en-US", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        })
      : createdAt,
    memberName: expense.schemeName,
    transactionScheme: expense.schemeName,
    date: validDate
      ? date.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : expense.date,
    description: `New Expense (${expense.category})`,
    amount: Number(expense.amount).toLocaleString("en-ZA", {
      style: "currency",
      currency: "ZAR",
    }),
    method: expense.type,
    joinedDate: createdAt,
    createdAt,
  };
};

const upsertDatabaseRow = (rows, incomingRow) => {
  const existingIndex =
    incomingRow.databaseId == null
      ? -1
      : rows.findIndex(
          (row) =>
            row.databaseId != null &&
            String(row.databaseId) === String(incomingRow.databaseId) &&
            (!incomingRow.sourceTable ||
              row.sourceTable === incomingRow.sourceTable),
        );

  if (existingIndex < 0) return [incomingRow, ...rows];

  return rows.map((row, index) =>
    index === existingIndex ? { ...row, ...incomingRow } : row,
  );
};

const removeDatabaseRow = (rows, databaseId, sourceTable) =>
  rows.filter(
    (row) =>
      String(row.databaseId ?? row.id) !== String(databaseId) ||
      (sourceTable && row.sourceTable !== sourceTable),
  );

const applyExpenseActivityRealtimeChange = (
  rows,
  payload,
  selectedSchemeName,
) => {
  const row =
    payload.eventType === "DELETE" ? payload.old : payload.new;
  if (!row) return rows;

  const databaseId = getDatabaseRowId(row);
  if (
    payload.eventType === "DELETE" ||
    row.scheme !== selectedSchemeName
  ) {
    return removeDatabaseRow(rows, databaseId, "schemes_expenses");
  }

  return upsertDatabaseRow(rows, mapExpenseActivity(row));
};

const applyExpenseRealtimeChange = (rows, payload, selectedSchemeName) => {
  const row =
    payload.eventType === "DELETE" ? payload.old : payload.new;
  if (!row) return rows;

  const databaseId = getDatabaseRowId(row);
  if (
    payload.eventType === "DELETE" ||
    row.scheme !== selectedSchemeName
  ) {
    return removeDatabaseRow(rows, databaseId);
  }

  return upsertDatabaseRow(rows, mapSchemeExpense(row));
};

const applyPaymentRealtimeChange = (rows, payload, selectedSchemeName) => {
  const row =
    payload.eventType === "DELETE" ? payload.old : payload.new;
  if (!row) return rows;

  const payment = mapSchemePayment(row);
  if (
    payload.eventType === "DELETE" ||
    payment.transactionScheme !== selectedSchemeName
  ) {
    return removeDatabaseRow(
      rows,
      payment.databaseId,
      "schemes_transactions",
    );
  }

  return upsertDatabaseRow(rows, payment);
};

const applyPaymentRowRealtimeChange = (rows, payload) => {
  const row = payload.eventType === "DELETE" ? payload.old : payload.new;
  if (!row) return rows;

  const databaseId = getDatabaseRowId(row);
  if (payload.eventType === "DELETE") {
    return rows.filter(
      (paymentRow) =>
        String(getDatabaseRowId(paymentRow)) !== String(databaseId),
    );
  }

  const existingIndex = rows.findIndex(
    (paymentRow) =>
      String(getDatabaseRowId(paymentRow)) === String(databaseId),
  );
  if (existingIndex < 0) return [row, ...rows];

  return rows.map((paymentRow, index) =>
    index === existingIndex ? row : paymentRow,
  );
};

function PasswordRecoveryRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    const redirectToPasswordUpdate = () => {
      if (window.location.pathname !== "/UpdatePassword") {
        navigate("/UpdatePassword", { replace: true });
      }
    };

    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const searchParams = new URLSearchParams(window.location.search);
    if (
      hashParams.get("type") === "recovery" ||
      searchParams.get("type") === "recovery"
    ) {
      redirectToPasswordUpdate();
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        redirectToPasswordUpdate();
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  return null;
}

function NavigationTransition({ children }) {
  const { pathname } = useLocation();
  const previousPathRef = useRef(pathname);
  const transitionOverlayRef = useRef(null);
  const columns = 12;
  const rows = 8;

  useLayoutEffect(() => {
    const pathChanged = previousPathRef.current !== pathname;
    previousPathRef.current = pathname;

    if (!pathChanged) return;

    const overlay = transitionOverlayRef.current;
    const panels = Array.from(overlay?.children ?? []);
    if (!overlay || panels.length === 0) return;

    gsap.set(panels, {
      scale: 1,
      opacity: 1,
      transformOrigin: "center center",
    });
    gsap.set(overlay, { autoAlpha: 1 });

    const transition = gsap.to(panels, {
      scale: 0,
      opacity: 0,
      duration: 0.5,
      ease: "power2.inOut",
      stagger: {
        amount: 0.5,
        ease: "power1.inOut",
        from: "start",
        grid: [rows, columns],
      },
      onComplete: () => gsap.set(overlay, { autoAlpha: 0 }),
    });

    return () => transition.kill();
  }, [pathname]);

  return (
    <>
      {children}
      <div
        ref={transitionOverlayRef}
        aria-hidden="true"
        className="fixed inset-0 z-[10000] grid gap-px pointer-events-auto"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          visibility: "hidden",
        }}
      >
        {Array.from({ length: columns * rows }, (_, index) => (
          <div key={index} className="bg-slate-950" />
        ))}
      </div>
    </>
  );
}

function App() {
  const [isOpen, setIsOpen] = useState(false);
  const [calenderState, setCalenderState] = useState(false);
  const calender_ref = useRef(null);
  const toggleMenu = () => setIsOpen(!isOpen);
  const openCalender = () => setCalenderState(!calenderState);
  const [overlayer, setOverlayer] = useState(false);

  const [toggleState, setToggleState] = useState(1);
  const [toggleMobileState, settoggleMobileState] = useState(1);

  const [value, onChange] = useState(new Date());
  const asOfDateISO = toLocalDateInputValue(value);
  const todayDateISO = toLocalDateInputValue(new Date());
  const actualDateCutoffISO =
    asOfDateISO < todayDateISO ? asOfDateISO : todayDateISO;
  const isProjectedDate = asOfDateISO > todayDateISO;
  const dateMode = isProjectedDate
    ? "Projected"
    : asOfDateISO < todayDateISO
      ? "Historical"
      : "Today";
  const formattedDate = value.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setCalenderState(false);
  }, [value]);

  //smooth scrolling
  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: true,
      allowNestedScroll: true,
    });

    return () => {
      lenis.destroy();
    };
  }, []);

  //props declared
  const [schemeSelectedState, setSchemeSelectedState] = useLocalStorage(
    "selected-scheme",
    0,
  );
  const [selectedMonth, setSelectedMonth] = useState("All Expenses (Year)");
  const [selectedCat, setSelectedCat] = useState("All Categories");

  const [logDetailsModal, setLogDetailsModal] = useState(false);
  const [logDetailsMemberName, setLogDetailsMemberName] = useState();
  const [logDetailsOccuredPeriod, setLogDetailsOccuredPeriod] = useState();
  const [logDetailsDate, setLogDetailsDate] = useState();
  const [logDetailsDescription, setLogDetailsDescription] = useState();
  const [logDetailsAmount, setLogDetailsAmount] = useState();
  const [logDetailsMethod, setLogDetailsMethod] = useState();
  const [logDetailsJoinedDate, setLogDetailsJoinedDate] = useState();
  const [isEditMember, setIsEditMember] = useState(false);

  const [isAddSchemeModal, setAddSchemeModal] = useState(false);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const activeAuthUserId = useRef(null);

  //schemes
  const allMembers = [
    {
      id: 1,
      memberName: "Sam",
      totPaid: 1500.0,
      status: "Paid",
      schemeName: "clubs",
      joinedDate: "2026-05-16",
      transactions: [
        { amount: 500, method: "Cash", date: "2026-05-16" },
        { amount: 500, method: "Cash", date: "2026-06-16" },
        { amount: 500, method: "Cash", date: "2026-07-16" },
      ],
    },
    {
      id: 2,
      memberName: "John",
      totPaid: 1120.0,
      status: "Ahead",
      schemeName: "Section 2 Society",
      joinedDate: "2026-03-16",
      transactions: [{ amount: 1120, method: "Cash", date: "2026-03-16" }],
    },
    {
      id: 3,
      memberName: "Vivian",
      totPaid: 22200.0,
      status: "Ahead",
      schemeName: "Section 2 Society",
      joinedDate: "2026-03-16",
      transactions: [{ amount: 22200.0, method: "Cash", date: "2026-03-16" }],
    },
    {
      id: 4,
      memberName: "Paul",
      totPaid: 500.0,
      status: "Paid",
      schemeName: "Section 2 Society",
      joinedDate: "2026-03-16",
      transactions: [{ amount: 500, method: "Cash", date: "2026-03-16" }],
    },
    {
      id: 5,
      memberName: "Jol",
      totPaid: 500.0,
      status: "Arrears",
      schemeName: "clubs",
      joinedDate: "2024-12-16",
      transactions: [{ amount: 500, method: "Cash", date: "2024-12-16" }],
    },
  ];

  const [LatestTransactions, setLatestTransactions] = useState([]);

  const [schemes, setSchemes] = useState([]);
  const dash_schemes = schemes;
  const [newExpenses, setExpenses] = useState([]);
  const [selectedSchemeName, setSelectedSchemeName] = useLocalStorage(
    "selected-scheme-name",
    "",
  );
  useEffect(() => {
    const schemeStartDate = toLocalDateInputValue(
      schemes.find((scheme) => scheme.scheme === selectedSchemeName)?.date,
    );
    if (
      /^\d{4}-\d{2}-\d{2}$/.test(schemeStartDate) &&
      asOfDateISO < schemeStartDate
    ) {
      onChange(new Date(`${schemeStartDate}T00:00:00`));
    }
  }, [schemes, selectedSchemeName, asOfDateISO]);
  const [members, setMembers] = useState(() => allMembers);
  const [schemePaymentRows, setSchemePaymentRows] = useState([]);
  const membersWithPayments = useMemo(() => {
    const paymentsByMember = new Map();
    schemePaymentRows.forEach((paymentRow) => {
      if (paymentRow.trans_user_id == null) return;
      const memberId = String(paymentRow.trans_user_id);
      const transactions = paymentsByMember.get(memberId) || [];
      const date = toLocalDateInputValue(paymentRow.created_at);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > actualDateCutoffISO) {
        return;
      }

      transactions.push({
        id: getDatabaseRowId(paymentRow),
        amount: Number(paymentRow.amount) || 0,
        method: paymentRow.method ?? "",
        date,
      });
      paymentsByMember.set(memberId, transactions);
    });

    return members.map((member) => {
      const linkedTransactions = paymentsByMember.get(String(member.id));
      const transactionHistory =
        linkedTransactions ?? (Array.isArray(member.transactions) ? member.transactions : null);
      if (!transactionHistory) return member;

      const transactions = transactionHistory.filter((transaction) => {
        const transactionDate = toLocalDateInputValue(transaction.date);
        return (
          /^\d{4}-\d{2}-\d{2}$/.test(transactionDate) &&
          transactionDate <= actualDateCutoffISO
        );
      });

      return {
        ...member,
        transactions,
        totPaid: transactions.reduce(
          (total, transaction) => total + (Number(transaction.amount) || 0),
          0,
        ),
      };
    });
  }, [members, schemePaymentRows, actualDateCutoffISO]);
  const accordionData = useMemo(() => {
    const historyByMemberAndYear = new Map();

    schemePaymentRows.forEach((paymentRow) => {
      if (paymentRow.trans_user_id == null) return;

      const date = toLocalDateInputValue(paymentRow.created_at);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > actualDateCutoffISO) {
        return;
      }

      const year = date.slice(0, 4);
      if (!year) return;

      const userId = String(paymentRow.trans_user_id);
      const key = `${userId}:${year}`;
      const linkedMember = membersWithPayments.find(
        (member) => String(member.id) === userId,
      );
      const paymentDetails = getPaymentDetails(
        paymentRow.trans_description ?? "",
      );
      const history = historyByMemberAndYear.get(key) || {
        userId,
        userName:
          linkedMember?.memberName ??
          linkedMember?.user_name ??
          paymentDetails.memberName,
        year,
        yearHistory: [],
      };

      history.yearHistory.push({
        id: getDatabaseRowId(paymentRow),
        date,
        amount: (Number(paymentRow.amount) || 0).toFixed(2),
        details: paymentRow.method ?? "",
      });
      historyByMemberAndYear.set(key, history);
    });

    return [...historyByMemberAndYear.values()]
      .map((history) => ({
        ...history,
        yearHistory: history.yearHistory.sort((first, second) =>
          second.date.localeCompare(first.date),
        ),
      }))
      .sort((first, second) => Number(second.year) - Number(first.year));
  }, [schemePaymentRows, membersWithPayments, actualDateCutoffISO]);
  const member_users = membersWithPayments;
  const [searchState, setSearchState] = useState("");
  const [payingMember, setPayingMember] = useState(null);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const paymentSavingRef = useRef(false);
  const [newMember, setNewMember] = useState("");
  const [isSavingMembers, setIsSavingMembers] = useState(false);
  const savingMembersRef = useRef(false);
  const [isAddMember, setIsAddMember] = useState(false);
  const [membersBehindStatus, setMembersBehindStatus] = useState("");

  // add scheme form input
  const [newScheme, setNewScheme] = useState("");
  const [newSchemeAmount, setNewSchemeAmount] = useState("");
  const [newSchemeStartingBal, setNewSchemeStartingBal] = useState("");
  const [newSchemeDate, setNewSchemeDate] = useState(new Date().getMonth());
  const [newSchemeYear, setNewSchemeYear] = useState(new Date().getFullYear());

  const filteredExpenses = newExpenses.filter((expense) => {
    const expenseDate = toLocalDateInputValue(expense.date);
    const monthQuery = selectedMonth.toLowerCase().trim();
    const catQuery = selectedCat.toLowerCase().trim();
    const schemeNameQuery = selectedSchemeName;

    const matchesMonth =
      monthQuery === "all expenses (year)" ||
      expense.month.toLowerCase().includes(monthQuery);
    const matchesCategory =
      catQuery === "all categories" ||
      expense.category.toLowerCase().includes(catQuery);
    const matchesSchemeName = expense.schemeName === schemeNameQuery;
    const matchesAsOfDate =
      /^\d{4}-\d{2}-\d{2}$/.test(expenseDate) &&
      expenseDate <= actualDateCutoffISO;

    return matchesMonth && matchesCategory && matchesSchemeName && matchesAsOfDate;
  });
  const asOfFinancialData = newExpenses
    .filter((expense) => {
      const expenseDate = toLocalDateInputValue(expense.date);
      return (
        expense.schemeName === selectedSchemeName &&
        /^\d{4}-\d{2}-\d{2}$/.test(expenseDate) &&
        expenseDate <= actualDateCutoffISO
      );
    })
    .reduce(
      (totals, expense) => {
        const type = expense.type?.trim().toLowerCase();
        const amount = Number(expense.amount) || 0;
        if (type === "refund / credit (inflow)") {
          totals.moneyIn += amount;
        } else {
          totals.moneyOut += amount;
        }
        return totals;
      },
      { moneyIn: 0, moneyOut: 0 },
    );

  const filteredMembers = membersWithPayments.filter((member) => {
    const memberSchemeName = member.schemeName ?? member.scheme_name;
    const memberName = member.memberName ?? member.user_name ?? "";
    const joinedDate = toLocalDateInputValue(member.joinedDate);
    const joinedByAsOfDate =
      !/^\d{4}-\d{2}-\d{2}$/.test(joinedDate) || joinedDate <= asOfDateISO;

    return (
      memberSchemeName === selectedSchemeName &&
      joinedByAsOfDate &&
      memberName.toLowerCase().includes(searchState.toLowerCase())
    );
  });

  const projectedContributions = isProjectedDate
    ? filteredMembers.reduce((total, member) => {
        const scheme = schemes.find(
          (item) => item.scheme === (member.schemeName ?? member.scheme_name),
        );
        const monthlyFee = Number(scheme?.monthlyContribution) || 0;
        const futureDueDates = getContributionDueDates(
          member.joinedDate,
          asOfDateISO,
        ).filter((dueDate) => dueDate > todayDateISO);
        return total + monthlyFee * futureDueDates.length;
      }, 0)
    : 0;

  const schemeSelected = (idx, schemeName) => {
    selectScheme(
      idx,
      schemeName,
      setSchemeSelectedState,
      setSelectedSchemeName,
    );
  };

  //OKRs
  const [payments, setPayments] = useState(filteredExpenses);
  const {
    totalSpentThisMonth,
    totalTransactionsThisMonth,
    totalSpentThisYear,
    totalTransactionsThisYear,
    topCategory,
    topCategoryAmount,
    topCategoryPercentage,
    totalSpentForRefundsAndCredits,
    totalTransactionsForRefundsAndCredits,
  } = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // Helper function to safely convert amounts to numbers (prevents string concatenation bugs like "10" + "20" = "1020")
    // Assuming your object has an 'amount' property. If it's named something else, change 'payment.amount' below.
    const getAmount = (val) => {
      const num = parseFloat(val);
      return isNaN(num) ? 0 : num;
    };

    // --- 1. SEPARATE REFUNDS/CREDITS VS REGULAR EXPENSES ---
    const refundPayments = filteredExpenses.filter((payment) => {
      const type = payment.type ? payment.type.trim().toLowerCase() : "";
      return type === "refund / credit (inflow)";
    });

    const regularPayments = filteredExpenses.filter((payment) => {
      const type = payment.type ? payment.type.trim().toLowerCase() : "";
      return type !== "refund / credit (inflow)";
    });

    // --- 2. CALCULATE REFUNDS/CREDITS ---
    const totalTransactionsForRefundsAndCredits = refundPayments.length;
    const totalSpentForRefundsAndCredits = refundPayments.reduce(
      (sum, payment) => sum + getAmount(payment.amount),
      0,
    );

    // --- 3. CALCULATE MONTH & YEAR TOTALS (Using regularPayments) ---
    const thisMonthPayments = regularPayments.filter((payment) => {
      const joinedDate = new Date(payment.date);
      return (
        joinedDate.getFullYear() === currentYear &&
        joinedDate.getMonth() === currentMonth
      );
    });

    const totalTransactionsThisMonth = thisMonthPayments.length;
    const totalSpentThisMonth = thisMonthPayments.reduce(
      (sum, payment) => sum + getAmount(payment.amount),
      0,
    );

    const thisYearPayments = regularPayments.filter((payment) => {
      const joinedDate = new Date(payment.date);
      return joinedDate.getFullYear() === currentYear;
    });

    const totalTransactionsThisYear = thisYearPayments.length;
    const totalSpentThisYear = thisYearPayments.reduce(
      (sum, payment) => sum + getAmount(payment.amount),
      0,
    );

    // --- 4. CALCULATE TOP CATEGORY (Occurrences, Amounts, and Percentages) ---
    // We group both 'count' and 'amount' into a single object per category
    const categoryStats = regularPayments.reduce((acc, payment) => {
      const category = payment.category ? payment.category.trim() : "Unknown";
      const amount = getAmount(payment.amount);

      if (!acc[category]) {
        acc[category] = { count: 0, amount: 0 };
      }

      acc[category].count += 1;
      acc[category].amount += amount;

      return acc;
    }, {});

    // Set safe defaults in case there is no data
    let topCategory = "No Data";
    let topCategoryAmount = 0;
    let topCategoryPercentage = 0;

    const categories = Object.keys(categoryStats);

    // The safeguard we discussed: only run reduce if categories exist!
    // The safeguard: only run reduce if categories exist!
    if (categories.length > 0) {
      // Find the top category based on highest amount, using occurrences (count) as a tie-breaker
      topCategory = categories.reduce((a, b) => {
        if (categoryStats[a].amount === categoryStats[b].amount) {
          // If amounts are equal, compare the occurrences
          return categoryStats[a].count > categoryStats[b].count ? a : b;
        }
        // Otherwise, prioritize by the highest amount spent
        return categoryStats[a].amount > categoryStats[b].amount ? a : b;
      });

      topCategoryAmount = categoryStats[topCategory].amount;

      // Calculate total spent across all regular payments to find the percentage
      const totalRegularSpent = regularPayments.reduce(
        (sum, payment) => sum + getAmount(payment.amount),
        0,
      );

      if (totalRegularSpent > 0) {
        // Calculate percentage and round to 2 decimal places
        topCategoryPercentage = Number(
          ((topCategoryAmount / totalRegularSpent) * 100).toFixed(2),
        );
      }
    }

    // --- 5. RETURN ALL CALCULATED VALUES ---
    return {
      totalSpentThisMonth,
      totalTransactionsThisMonth,
      totalSpentThisYear,
      totalTransactionsThisYear,
      topCategory,
      topCategoryAmount,
      topCategoryPercentage,
      totalSpentForRefundsAndCredits,
      totalTransactionsForRefundsAndCredits,
    };
  }, [filteredExpenses]);

  let activeTab = (idx) => {
    setToggleState(idx);
  };
  let toggleTabMobile = (idx) => {
    settoggleMobileState(idx);
  };

  const financialData = filteredExpenses.reduce(
    (acc, expense) => {
      const type = expense.type ? expense.type.toLowerCase().trim() : "";
      const amount = Number(expense.amount) || 0;

      if (type === "refund / credit (inflow)") {
        acc.moneyIn += amount;
      } else {
        acc.moneyOut += amount;
      }

      return acc;
    },
    { moneyIn: 0, moneyOut: 0 },
  );
  const netDifference = financialData.moneyIn - financialData.moneyOut;

  const handleConfirmPayment = async (amount, method, date, targetMemberId) => {
    if (paymentSavingRef.current) return false;

    const numericAmount = parseFloat(amount);

    if (isNaN(numericAmount) || numericAmount <= 0) {
      return false;
    }

    if (
      !payingMember ||
      !selectedSchemeName ||
      !date ||
      targetMemberId == null
    ) {
      toast.error("Select a saved member, scheme, and payment date.");
      return false;
    }

    const targetMember = membersWithPayments.find(
      (member) =>
        String(member.id) === String(targetMemberId) &&
        (member.schemeName ?? member.scheme_name) === selectedSchemeName,
    );
    if (targetMember?.id == null) {
      toast.error("Select a saved member before recording a payment.");
      return false;
    }

    paymentSavingRef.current = true;
    setPaymentSaving(true);
    try {
      const {
        data: { user: authenticatedUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !authenticatedUser) {
        toast.error(authError?.message || "Sign in to record a payment.");
        return false;
      }

      const { data, error } = await supabase
        .from("schemes_transactions")
        .insert([
          {
            created_at: toLocalDateTimestamp(date),
            trans_description: `Payment from "${payingMember}" scheme name: ${selectedSchemeName}`,
            amount: numericAmount.toFixed(2),
            method,
            member_id: authenticatedUser.id,
            trans_user_id: targetMember.id,
          },
        ])
        .select("*")
        .single();

      if (error) throw error;
      setSchemePaymentRows((currentRows) =>
        applyPaymentRowRealtimeChange(currentRows, {
          eventType: "INSERT",
          new: data,
        }),
      );

      setLatestTransactions((prevTransactions) =>
        upsertDatabaseRow(prevTransactions, mapSchemePayment(data)),
      );

      toast.success("Payment successful", { className: "notifier_bg" });
      return true;
    } catch (error) {
      console.error("Could not save payment transaction:", error);
      toast.error("Could not save payment. Please try again.", {
        className: "notifier_bg",
      });
      return false;
    } finally {
      paymentSavingRef.current = false;
      setPaymentSaving(false);
    }
  };

  const [paymentMethod, setPaymentMethod] = useState("");
  let memberIndex = 0;

  const addMore = () => {
    let members = document.getElementById("AddMoreMembers");
    // setDynamicMembers(prev => [...prev, ""]);
    memberIndex++;

    members.innerHTML += `<div class="flex gap-2 items-center flex-row mt-3 w-full" id="member-${memberIndex}">
    <input class="border-white border rounded-xl p-3 
    focus:border-white focus:outline-white text-white 
    w-full member-name-input" type="text" placeholder="Enter Member Name" />
    <p class="border border-white rounded-xl w-12 h-12 
    grid place-content-center text-white shrink-0 hover:-translate-y-1
    cursor-pointer" onclick="this.parentElement.remove()">
      <i class="fa-solid fa-trash"></i>
    </p>
    </div>`;
  };

  const saveMember = async (e) => {
    e.preventDefault();

    const existingNamesSet = new Set(
      members
        .map((member) => member.memberName?.trim().toLowerCase())
        .filter(Boolean),
    );

    const dynamicInputs = document.querySelectorAll(".member-name-input");

    const dynamicNames = Array.from(dynamicInputs)
      .map((input) => input.value.trim())
      .filter(
        (name) => name !== "" && !existingNamesSet.has(name.toLowerCase()),
      );

    const membersToAdd = [];
    const currentDate = new Date().toISOString().split("T")[0];
    const mainMemberName = newMember.trim();

    if (mainMemberName && !existingNamesSet.has(mainMemberName.toLowerCase())) {
      membersToAdd.push({
        memberName: mainMemberName,
        joinedDate: currentDate,
        schemeName: selectedSchemeName,
        totPaid: 0,
        status: "Arrears",
        transactions: [],
      });

      existingNamesSet.add(mainMemberName.toLowerCase());
    }

    dynamicNames.forEach((name) => {
      const lowerName = name.toLowerCase();

      if (!existingNamesSet.has(lowerName)) {
        membersToAdd.push({
          memberName: name,
          joinedDate: currentDate,
          schemeName: selectedSchemeName,
          totPaid: 0,
          status: "Arrears",
          transactions: [],
        });

        existingNamesSet.add(lowerName);
      }
    });

    if (membersToAdd.length === 0) {
      toast.error("Nothing to save");
      return;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error("Not logged in or error getting user:", userError);
        toast.error("Sign in to add members.");
        return;
      }

      if (!selectedSchemeName) {
        toast.error("Select a scheme before adding members.");
        return;
      }

      const selectedScheme = schemes.find(
        (scheme) => scheme.scheme === selectedSchemeName,
      );
      const schemeMonthlyContribution =
        Number(
          selectedScheme?.monthly_contribution ??
            selectedScheme?.monthlyContribution,
        ) || 0;

      const dbMembers = membersToAdd.map((member) => ({
        user_name: member.memberName,
        joined_date: member.joinedDate,
        type: "Scheme Member",
        profile_picture: "",
        scheme_name: member.schemeName,
        scheme_Monthly_contribution: Number(schemeMonthlyContribution).toFixed(
          2,
        ),
        member_id: user.id,
      }));

      const { data, error } = await supabase
        .from("Users")
        .insert(dbMembers)
        .select();

      if (error) {
        toast.error(error.message || "Could not save members.");
        return;
      }

      const savedMembers = (data || []).map((savedMember, index) => ({
        id: savedMember.id,
        memberName: savedMember.member_name || membersToAdd[index].memberName,
        joinedDate: savedMember.joined_date || membersToAdd[index].joinedDate,
        schemeName: savedMember.scheme_name || selectedSchemeName,
        monthlyContribution:
          Number(savedMember.scheme_Monthly_contribution) ||
          schemeMonthlyContribution,
        scheme_Monthly_contribution:
          Number(savedMember.scheme_Monthly_contribution) ||
          schemeMonthlyContribution,
        totPaid: 0,
        status: "Arrears",
        transactions: [],
      }));

      setMembers((prev) => [...prev, ...savedMembers]);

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
          memberName: savedMembers
            .map((member) => member.memberName)
            .join(", "),
          transactionScheme: selectedSchemeName,
          date: new Date(currentDate).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          description:
            savedMembers.length === 1 ? "New Member" : "New Members Added",
          amount: "",
          joinedDate: currentDate,
          method: "",
        },
        ...prevTransactions,
      ]);

      setNewMember("");
      setIsAddMember(false);

      dynamicInputs.forEach((input) => {
        input.value = "";
      });

      const membersContainer = document.getElementById("AddMoreMembers");
      if (membersContainer) {
        membersContainer.innerHTML = "";
      }

      toast.success("Saved successfully", { className: "notifier_bg" });
    } catch (error) {
      console.error("Could not save members:", error);
      toast.error("Could not save members. Please try again.");
    }
  };

  const updateMember = async (edtID, edtNm) => {
    const oldMember = members.find(
      (member) => String(member.id) === String(edtID),
    );
    const memberName = String(edtNm.memberName ?? "").trim();

    if (!memberName) {
      toast.error("Enter a member name.");
      return false;
    }

    const duplicateMember = members.find(
      (member) =>
        String(member.id) !== String(edtID) &&
        String(member.memberName ?? member.user_name ?? "")
          .trim()
          .toLowerCase() === memberName.toLowerCase() &&
        (member.schemeName ?? member.scheme_name) ===
          (oldMember?.schemeName ?? oldMember?.scheme_name ?? selectedSchemeName),
    );
    if (duplicateMember) {
      toast.error("A member with this name already exists in the scheme.");
      return false;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast.error("Sign in to update members.");
        return false;
      }

      const updates = { user_name: memberName };
      if (edtNm.monthlyContribution !== undefined) {
        updates.scheme_Monthly_contribution = Number(
          edtNm.monthlyContribution,
        ) || 0;
      }

      const { data, error } = await supabase
        .from("Users")
        .update(updates)
        .eq("id", edtID)
        .eq("member_id", user.id)
        .select("*")
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        toast.error("Member could not be updated.");
        return false;
      }

      const updatedMember = {
        ...oldMember,
        id: data.id,
        memberName: data.user_name ?? data.member_name ?? memberName,
        joinedDate: data.joined_date ?? oldMember?.joinedDate,
        schemeName: data.scheme_name ?? oldMember?.schemeName,
        monthlyContribution: Number(
          data.scheme_Monthly_contribution ??
            oldMember?.scheme_Monthly_contribution ??
            edtNm.monthlyContribution ??
            oldMember?.monthlyContribution ??
            0,
        ),
        scheme_Monthly_contribution: Number(
          data.scheme_Monthly_contribution ??
            oldMember?.scheme_Monthly_contribution ??
            edtNm.monthlyContribution ??
            oldMember?.monthlyContribution ??
            0,
        ),
      };

      setMembers((prevMembers) =>
        prevMembers.map((member) =>
          String(member.id) === String(edtID) ? updatedMember : member,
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
          memberName,
          oldMemberName: oldMember?.memberName || "N/A",
          transactionScheme: selectedSchemeName,
          description: "Edited Member Details",
          amount: "",
          date: new Date().toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          joinedDate: oldMember?.joinedDate || "N/A",
          method: "",
        },
        ...prevTransactions,
      ]);

      setIsEditMember(false);
      toast.success("Updated Member", { className: "notifier_bg" });
      return true;
    } catch (error) {
      console.error("Could not update member:", error);
      toast.error(error.message || "Could not update member.");
      return false;
    }
  };

  const [totalSchemeYearlyContribution, setTotalSchemeYearlyContribution] =
    useState(0);
  const getProjectedContributionForPeriod = (member, year, month) => {
    if (!isProjectedDate) return 0;

    const scheme = schemes.find(
      (item) => item.scheme === (member.schemeName ?? member.scheme_name),
    );
    const monthlyFee = Number(scheme?.monthlyContribution) || 0;
    return getContributionDueDates(member.joinedDate, asOfDateISO)
      .filter(
        (dueDate) =>
          dueDate > todayDateISO &&
          dueDate.slice(0, 4) === String(year) &&
          (month == null || Number(dueDate.slice(5, 7)) - 1 === month),
      )
      .length * monthlyFee;
  };

  useEffect(() => {
    const currentYear = value.getFullYear();
    setTotalSchemeYearlyContribution(
      membersWithPayments
        .filter((member) => member.schemeName === selectedSchemeName)
        .reduce((total, member) => {
          const actualTotal = (member.transactions ?? []).reduce(
            (sum, transaction) =>
              toLocalDateInputValue(transaction.date).slice(0, 4) ===
              String(currentYear)
                ? sum + (Number(transaction.amount) || 0)
                : sum,
            0,
          );
          return (
            total +
            actualTotal +
            getProjectedContributionForPeriod(member, currentYear)
          );
        }, 0),
    );
  }, [membersWithPayments, selectedSchemeName, value, isProjectedDate, schemes]);

  const [totalSchemeMonthlyContribution, setTotalSchemeMonthlyContribution] =
    useState(0);
  useEffect(() => {
    const currentMonth = value.getMonth();
    const currentYear = value.getFullYear();

    const total = membersWithPayments
      .filter((member) => member.schemeName === selectedSchemeName)
      .reduce((sum, member) => {
        const monthlyTotal = (member.transactions || []).reduce((txSum, tx) => {
          const txDate = new Date(tx.date);

          if (
            txDate.getMonth() === currentMonth &&
            txDate.getFullYear() === currentYear
          ) {
            return txSum + Number(tx.amount);
          }

          return txSum;
        }, 0);

        return (
          sum +
          monthlyTotal +
          getProjectedContributionForPeriod(member, currentYear, currentMonth)
        );
      }, 0);

    setTotalSchemeMonthlyContribution(total);
  }, [membersWithPayments, selectedSchemeName, value, isProjectedDate, schemes]);

  const [yearlyTarget, setYearlyTarget] = useState(0);
  useEffect(() => {
    setYearlyTarget(
      schemes.find((scheme) => scheme.scheme === selectedSchemeName)
        ?.monthlyContribution *
        filteredMembers.length *
        12,
    );
  }, [
    saveMember,
    handleConfirmPayment,
    selectedSchemeName,
    filteredMembers.length,
  ]);

  const [monthlyTarget, setMonthlyTarget] = useState(0);
  useEffect(() => {
    setMonthlyTarget(
      schemes.find((scheme) => scheme.scheme === selectedSchemeName)
        ?.monthlyContribution * filteredMembers.length,
    );
  }, [
    saveMember,
    handleConfirmPayment,
    selectedSchemeName,
    filteredMembers.length,
  ]);

  const [totalCash, setTotalCash] = useState({ monthly: 0, yearly: 0 });
  const [totalEFT, setTotalEFT] = useState({ monthly: 0, yearly: 0 });
  const [totalOther, setTotalOther] = useState({ monthly: 0, yearly: 0 });

  useEffect(() => {
    const filteredPaymentMethodAmount = () => {
      const currYear = value.getFullYear();
      const currMonth = value.getMonth();

      return membersWithPayments
        .filter((member) => member.schemeName === selectedSchemeName)
        .reduce(
          (sums, member) => {
            member.transactions
              .filter((tx) => tx.method === "Cash")
              .forEach((tx) => {
                const txDate = new Date(tx.date);
                if (txDate.getFullYear() === currYear) {
                  sums.yearly += tx.amount;
                  if (txDate.getMonth() === currMonth) {
                    sums.monthly += tx.amount;
                  }
                }
              });
            return sums;
          },
          { monthly: 0, yearly: 0 },
        );
    };
    setTotalCash(filteredPaymentMethodAmount());
  }, [membersWithPayments, selectedSchemeName, value]);

  useEffect(() => {
    const filteredPaymentMethodAmount = () => {
      const currYear = value.getFullYear();
      const currMonth = value.getMonth();

      return membersWithPayments
        .filter((member) => member.schemeName === selectedSchemeName)
        .reduce(
          (sums, member) => {
            member.transactions
              .filter((tx) => tx.method === "EFT")
              .forEach((tx) => {
                const txDate = new Date(tx.date);
                if (txDate.getFullYear() === currYear) {
                  sums.yearly += tx.amount;
                  if (txDate.getMonth() === currMonth) {
                    sums.monthly += tx.amount;
                  }
                }
              });
            return sums;
          },
          { monthly: 0, yearly: 0 },
        );
    };
    setTotalEFT(filteredPaymentMethodAmount());
  }, [membersWithPayments, selectedSchemeName, value]);

  useEffect(() => {
    const filteredPaymentMethodAmount = () => {
      const currYear = value.getFullYear();
      const currMonth = value.getMonth();

      return membersWithPayments
        .filter((member) => member.schemeName === selectedSchemeName)
        .reduce(
          (sums, member) => {
            member.transactions
              .filter(
                (tx) =>
                  tx.method === "Other" ||
                  tx.method === "Mobile Money" ||
                  tx.method === "Direct Deposit",
              )
              .forEach((tx) => {
                const txDate = new Date(tx.date);
                if (txDate.getFullYear() === currYear) {
                  sums.yearly += tx.amount;
                  if (txDate.getMonth() === currMonth) {
                    sums.monthly += tx.amount;
                  }
                }
              });
            return sums;
          },
          { monthly: 0, yearly: 0 },
        );
    };
    setTotalOther(filteredPaymentMethodAmount());
  }, [membersWithPayments, selectedSchemeName, value]);

  const getTransactionsForAsOfDate = (member) => {
    const transactions = member?.transactions ?? [];
    if (!isProjectedDate) return transactions;

    const scheme = schemes.find(
      (item) => item.scheme === (member.schemeName ?? member.scheme_name),
    );
    const monthlyFee = Number(scheme?.monthlyContribution) || 0;
    if (monthlyFee <= 0) return transactions;

    const projectedTransactions = getContributionDueDates(
      member.joinedDate,
      asOfDateISO,
    )
      .filter((dueDate) => dueDate > todayDateISO)
      .map((date) => ({ date, amount: monthlyFee, method: "Projected" }));

    return [...transactions, ...projectedTransactions];
  };

  const getMemberStatus = (member, scheme) => {
    if (
      !member ||
      !scheme ||
      typeof scheme.monthlyContribution === "undefined"
    ) {
      member.status = "Pending";
      return "Pending";
    }

    const monthlyFee = Number(scheme.monthlyContribution) || 0;

    if (monthlyFee <= 0) {
      member.status = "Pending";
      return "Pending";
    }

    const transactions = getTransactionsForAsOfDate(member);
    const today = new Date(`${asOfDateISO}T00:00:00`);

    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();

    // =========================================================
    // 1. MEMBER JOINED DATE
    // =========================================================

    if (!member.joinedDate) {
      member.status = "Pending";
      return "Pending";
    }

    const joinedDate = new Date(member.joinedDate);

    if (isNaN(joinedDate.getTime())) {
      member.status = "Pending";
      return "Pending";
    }

    const startYear = joinedDate.getFullYear();
    const startMonth = joinedDate.getMonth();

    // =========================================================
    // 2. MONTHS COMPLETED BEFORE CURRENT MONTH
    //
    // Example:
    // Joined: May
    // Current: August
    //
    // Completed months:
    // May, June, July = 3
    //
    // August is NOT included yet.
    // =========================================================

    const previousMonthsCount = Math.max(
      0,
      (currentYear - startYear) * 12 + (currentMonth - startMonth),
    );

    // =========================================================
    // 3. EXPECTED PAYMENT FOR PREVIOUS MONTHS
    // =========================================================

    const expectedBeforeCurrentMonth = previousMonthsCount * monthlyFee;

    // =========================================================
    // 4. TOTAL PAID BEFORE CURRENT MONTH
    // =========================================================

    const paidBeforeCurrentMonth = transactions
      .filter((tx) => {
        if (!tx.date) return false;

        const txDate = new Date(tx.date);

        return (
          txDate.getFullYear() < currentYear ||
          (txDate.getFullYear() === currentYear &&
            txDate.getMonth() < currentMonth)
        );
      })
      .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

    // =========================================================
    // 5. PREVIOUS ARREARS
    //
    // Current month is NOT included here.
    // =========================================================

    const previousArrears = Math.max(
      0,
      expectedBeforeCurrentMonth - paidBeforeCurrentMonth,
    );

    // =========================================================
    // 6. CURRENT MONTH PAYMENT
    // =========================================================

    const paidThisMonth = transactions
      .filter((tx) => {
        if (!tx.date) return false;

        const txDate = new Date(tx.date);

        return (
          txDate.getFullYear() === currentYear &&
          txDate.getMonth() === currentMonth
        );
      })
      .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

    // =========================================================
    // 7. NO PREVIOUS ARREARS
    // =========================================================

    if (previousArrears === 0) {
      if (paidThisMonth === 0) {
        member.status = "Awaiting Payment";
        return "Awaiting Payment";
      }

      if (paidThisMonth < monthlyFee) {
        member.status = "Partially Paid";
        return "Partially Paid";
      }

      if (paidThisMonth === monthlyFee) {
        member.status = "Paid";
        return "Paid";
      }

      if (paidThisMonth > monthlyFee) {
        member.status = "Ahead";
        return "Ahead";
      }
    }

    // =========================================================
    // 8. PREVIOUS ARREARS EXIST
    //
    // Current month's payment must first clear the
    // old arrears, then satisfy the current month.
    // =========================================================

    const amountNeededToBecomePaid = previousArrears + monthlyFee;

    // Still clearing old arrears/current contribution
    if (paidThisMonth < amountNeededToBecomePaid) {
      member.status = "Arrears";
      return "Arrears";
    }

    // Old arrears cleared + current month paid
    if (paidThisMonth === amountNeededToBecomePaid) {
      member.status = "Paid";
      return "Paid";
    }

    // More than everything required
    if (paidThisMonth > amountNeededToBecomePaid) {
      member.status = "Ahead";
      return "Ahead";
    }

    member.status = "Pending";
    return "Pending";
  };

  const getMemberArrears = (member, scheme) => {
    if (!member || !scheme) {
      return 0;
    }

    const monthlyFee = Number(scheme.monthlyContribution) || 0;
    if (monthlyFee <= 0) {
      return 0;
    }
    if (!member.joinedDate) {
      return 0;
    }

    const joinedDate = new Date(member.joinedDate);
    if (isNaN(joinedDate.getTime())) {
      return 0;
    }

    const transactions = getTransactionsForAsOfDate(member);
    const totalExpected =
      getContributionDueDates(member.joinedDate, asOfDateISO).length *
      monthlyFee;
    const totalPaid = transactions
      .filter((transaction) => {
        const transactionDate = toLocalDateInputValue(transaction.date);
        return (
          /^\d{4}-\d{2}-\d{2}$/.test(transactionDate) &&
          transactionDate <= asOfDateISO
        );
      })
      .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

    // 4. Calculate real-time arrears
    const currentArrears = Math.max(0, totalExpected - totalPaid);

    return currentArrears;
  };

  const logDetails = (
    occuredPeriod,
    memberName,
    date,
    description,
    amount,
    method,
    joinedDate,
  ) => {
    setLogDetailsModal(true);
    setLogDetailsMemberName(memberName);
    setLogDetailsDate(date);
    setLogDetailsDescription(description);
    setLogDetailsAmount(amount);
    setLogDetailsMethod(method);
    setLogDetailsOccuredPeriod(occuredPeriod);
    setLogDetailsJoinedDate(joinedDate);
  };

  const [selectedActivity, setSelectedActivity] = useState(null);
  const getPreviousActivity = (transaction) => {
    const schemeTransactions = latestTransactionsForSelectedScheme.filter(
      (item) => item.memberName === transaction.memberName,
    );

    const currentIndex = schemeTransactions.findIndex(
      (item) => item.id === transaction.id,
    );

    if (currentIndex === -1) {
      return null;
    }
    if (currentIndex === schemeTransactions.length - 1) {
      return null;
    }

    return schemeTransactions[currentIndex + 1];
  };
  const logDetailsModalWithValues = (transaction) => {
    const previousActivity = getPreviousActivity(transaction);

    setSelectedActivity({
      current: transaction,
      previous: previousActivity,
    });

    setLogDetailsMemberName(transaction.memberName);
    setLogDetailsDate(transaction.date);
    setLogDetailsDescription(transaction.description);
    setLogDetailsAmount(transaction.amount);
    setLogDetailsMethod(transaction.method);
    setLogDetailsOccuredPeriod(transaction.occuredPeriod);
    setLogDetailsJoinedDate(transaction.joinedDate);

    setLogDetailsModal(true);
  };

  const latestTransactionsForSelectedScheme = LatestTransactions.filter(
    (transaction) => {
      const transactionDate = toLocalDateInputValue(
        transaction.createdAt ??
          transaction.joinedDate ??
          transaction.date ??
          transaction.occuredPeriod,
      );
      const hasTransactionDate = /^\d{4}-\d{2}-\d{2}$/.test(transactionDate);

      return (
        transaction.transactionScheme === selectedSchemeName &&
        (!hasTransactionDate || transactionDate <= actualDateCutoffISO)
      );
    },
  ).sort(
    (first, second) =>
      getActivityTimestamp(second) - getActivityTimestamp(first),
  );
  const currentActivity = selectedActivity?.current;
  const previousActivity = selectedActivity?.previous;

  const hasValue = (value) => {
    return (
      value !== null &&
      value !== undefined &&
      value !== "" &&
      value !== "N/A" &&
      value !== "None"
    );
  };

  const formatAmount = (amount) => {
    return amount.toLocaleString("en-ZA", {
      style: "currency",
      currency: "ZAR",
    });
  };
  const formatDate = (date) => {
    if (!date) {
      return "None";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleDateString("en-ZA", {
      timeZone: "Africa/Johannesburg",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // add scheme modal
  const handleSchemeNameInputChange = (e) => setNewScheme(e.target.value);
  const handleSchemeAmountInputChange = (e) => {
    const numericString = e.target.value.replace(/[^0-9]/g, "");
    const cents = parseInt(numericString || "0", 10);
    setNewSchemeAmount(cents / 100);
  };
  const handleSchemeStartingBalInputChange = (e) => {
    const numericString = e.target.value.replace(/[^0-9]/g, "");
    const cents = parseInt(numericString || "0", 10);
    setNewSchemeStartingBal(cents / 100);
  };
  const handleSchemeDateInputChange = (e) => setNewSchemeDate(e.target.value);
  const handleSchemeYearInputChange = (e) => setNewSchemeYear(e.target.value);

  const upsertScheme = (currentSchemes, incomingScheme) => {
    const existingIndex = currentSchemes.findIndex((scheme) =>
      incomingScheme.id != null
        ? scheme.id === incomingScheme.id
        : scheme.scheme === incomingScheme.scheme,
    );
    if (existingIndex === -1) return [...currentSchemes, incomingScheme];

    return currentSchemes.map((scheme, index) =>
      index === existingIndex ? incomingScheme : scheme,
    );
  };

  const removeSchemeRow = (currentSchemes, removedScheme) =>
    currentSchemes.filter((scheme) =>
      removedScheme.id != null
        ? scheme.id !== removedScheme.id
        : scheme.scheme !== removedScheme.scheme,
    );

  const mapSchemeForApp = (scheme) => {
    const startingBalDate = scheme.starting_bal_date;
    let date = scheme.created_at;

    if (typeof startingBalDate === "string" && startingBalDate.trim()) {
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
          date = new Date(
            Number(monthYearMatch[2]),
            monthIndex,
            1,
          ).toISOString();
        }
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(startingBalDate)) {
        date = startingBalDate;
      } else if (/^\d{1,2}\/\d{4}$/.test(startingBalDate)) {
        const [month, year] = startingBalDate.split("/").map(Number);
        date = new Date(year, month - 1, 1).toISOString();
      }
    }

    return {
      ...scheme,
      monthlyContribution: Number(scheme.monthly_contribution) || 0,
      startingBal: Number(scheme.starting_bal) || 0,
      date,
    };
  };

  const isSavingScheme = useRef(false);
  const [schemeLoadBtn, setSchemeLoadBtn] = useState(false);

  const showDuplicateSchemeToast = (
    schemeName,
    setSchemeName = setNewScheme,
  ) => {
    const currentYear = new Date().getFullYear();
    const cleanName = schemeName.trim();
    const yearSuggestion = cleanName.endsWith(String(currentYear))
      ? `${cleanName} Club`
      : `${cleanName} ${currentYear}`;
    const suggestions = [
      yearSuggestion,
      `${cleanName} 2`,
      `${cleanName} Pro`,
    ];

    toast.error(
      (t) => (
        <div className="flex flex-col gap-2 font-[Poppins,sans-serif]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[13.5px] font-semibold tracking-tight text-white">
                Scheme name unavailable
              </p>
              <p className="text-xs text-white/65 mt-0.5">
                <span className="text-rose-300/90 font-medium">
                  "{cleanName}"
                </span>{" "}
                is already in use. Pick a quick alternative:
              </p>
            </div>
            <button
              type="button"
              onClick={() => toast.dismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-white/40 hover:text-white/80 text-xs leading-none px-1 py-0.5 rounded transition"
            >
              ✕
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  setSchemeName(suggestion);
                  toast.dismiss(t.id);
                }}
                className="px-2.5 py-1 rounded-md text-xs font-medium bg-white/[0.07] hover:bg-white/15 active:scale-[0.98] text-white/90 border border-white/10 hover:border-white/25 cursor-pointer transition"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ),
      {
        id: "duplicate-scheme-error",
        duration: 7000,
        style: {
          background: "rgba(18, 18, 23, 0.88)",
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          color: "rgba(255, 255, 255, 0.92)",
          border: "1px solid rgba(244, 63, 94, 0.35)",
          boxShadow: "0 12px 32px -8px rgba(0, 0, 0, 0.65)",
          borderRadius: "12px",
          padding: "12px 14px",
          maxWidth: "380px",
        },
        iconTheme: {
          primary: "#fb7185",
          secondary: "#18181b",
        },
      },
    );
  };

  const saveScheme = async () => {
    if (isSavingScheme.current) return;
    const schemeName = newScheme.trim();
    if (!schemeName) {
      toast.error("Fill in the scheme name field");
      return;
    }
    if (!newSchemeAmount) {
      toast.error("Fill in the scheme monthly contrubution amount field");
      return;
    }

    setSchemeLoadBtn(true);
    isSavingScheme.current = true;
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast.error("Sign in to create a scheme.");
        return;
      }

      const schemeSearchPattern = schemeName.replace(/[\\%_]/g, "\\$&");
      const { data: existingScheme, error: existingSchemeError } =
        await supabase
          .from("members_schemes")
          .select("*")
          .ilike("scheme", schemeSearchPattern)
          .limit(1)
          .maybeSingle();

      if (existingSchemeError) {
        throw existingSchemeError;
      }

      if (existingScheme) {
        showDuplicateSchemeToast(schemeName);
        return;
      }

      const fullDate = new Date(newSchemeYear, newSchemeDate, 1);
      const startingBalDateText = fullDate.toLocaleDateString("en-ZA", {
        month: "long",
        year: "numeric",
      });

      const schemeToAdd = {
        scheme: schemeName,
        monthly_contribution: Number(newSchemeAmount),
        starting_bal: Number(newSchemeStartingBal) || 0,
        starting_bal_date: startingBalDateText,
        created_at: new Date().toISOString(),
        member_id: user.id,
      };

      const { data, error } = await supabase
        .from("members_schemes")
        .insert([schemeToAdd])
        .select();

      if (error) {
        if (error.code === "23505") {
          showDuplicateSchemeToast(schemeName);
          return;
        }
        console.error("Error saving scheme to Supabase:", error);
        toast.error(error.message || "Could not save scheme.");
        return;
      } else {
        toast.success(
          (t) => (
            <div className="flex items-center justify-between gap-3">
              <span>
                Scheme {schemeName} has been Created! You can now start adding
                members.
              </span>
              <button
                onClick={() => toast.dismiss(t.id)}
                className="text-gray-400 hover:text-gray-600 font-bold"
              >
                ✕
              </button>
            </div>
          ),
          { duration: 10500 },
        );
      }

      const insertedScheme = data[0];
      const appScheme = {
        ...insertedScheme,
        monthlyContribution: Number(insertedScheme.monthly_contribution),
        startingBal: Number(insertedScheme.starting_bal) || 0,
        date: insertedScheme.starting_bal_date || insertedScheme.created_at,
      };
      setSchemes((prev) => upsertScheme(prev, appScheme));

      schemeSelected(dash_schemes.length, insertedScheme.scheme);

      setNewScheme("");
      setNewSchemeAmount("");
      setNewSchemeStartingBal("");
      setNewSchemeDate(new Date().getMonth());
      setNewSchemeYear(new Date().getFullYear());
      setAddSchemeModal(false);
    } catch (error) {
      console.error("Could not save scheme:", error);
      toast.error(error.message || "Could not save scheme. Please try again.");
    } finally {
      isSavingScheme.current = false;
      setSchemeLoadBtn(false);
    }
  };

  const updateScheme = async (
    schemeId,
    changes,
    setSchemeName = setNewScheme,
  ) => {
    const schemeName = changes.scheme?.trim();
    const monthlyContribution = Number(changes.monthlyContribution);
    const startingBal = Number(changes.startingBal);
    const hasSelectedMonthYear =
      Number.isInteger(changes.month) && Number.isInteger(changes.year);
    const schemeDate = hasSelectedMonthYear
      ? new Date(changes.year, changes.month, 1)
      : new Date(changes.date);
    const startingBalDateText = schemeDate.toLocaleDateString("en-ZA", {
      month: "long",
      year: "numeric",
    });

    if (
      schemeId == null ||
      !schemeName ||
      !Number.isFinite(monthlyContribution) ||
      monthlyContribution <= 0 ||
      !Number.isFinite(startingBal) ||
      startingBal < 0 ||
      Number.isNaN(schemeDate.getTime())
    ) {
      toast.error(
        "Enter a valid scheme name, contribution, balance, and date.",
      );
      return false;
    }

    if (!user?.id) {
      toast.error("Sign in to update this scheme.");
      return false;
    }

    const schemeSearchPattern = schemeName.replace(/[\\%_]/g, "\\$&");
    let existingScheme;
    let duplicateCheckError;
    try {
      ({ data: existingScheme, error: duplicateCheckError } = await supabase
        .from("members_schemes")
        .select("id")
        .ilike("scheme", schemeSearchPattern)
        .neq("id", schemeId)
        .limit(1)
        .maybeSingle());
    } catch (requestError) {
      console.error("Could not check for duplicate scheme names:", requestError);
      toast.error("Could not verify the scheme name. Please try again.");
      return false;
    }

    if (duplicateCheckError) {
      console.error(
        "Could not check for duplicate scheme names:",
        duplicateCheckError,
      );
      toast.error("Could not verify the scheme name. Please try again.");
      return false;
    }

    if (existingScheme) {
      showDuplicateSchemeToast(schemeName, setSchemeName);
      return false;
    }

    let data;
    let error;
    try {
      ({ data, error } = await supabase
        .from("members_schemes")
        .update({
          scheme: schemeName,
          monthly_contribution: monthlyContribution,
          starting_bal: startingBal,
          starting_bal_date: startingBalDateText,
          created_at: schemeDate.toISOString(),
        })
        .eq("id", schemeId)
        .eq("member_id", user.id)
        .select("*")
        .maybeSingle());
    } catch (requestError) {
      console.error("Error updating scheme in Supabase:", requestError);
      toast.error("Could not update scheme. Please try again.");
      return false;
    }

    if (error) {
      console.error("Error updating scheme in Supabase:", error);
      if (error.code === "23505") {
        showDuplicateSchemeToast(schemeName, setSchemeName);
        return false;
      }
      toast.error("Could not update scheme. Please try again.");
      return false;
    }

    if (!data) {
      toast.error(
        "Scheme not found or you do not have permission to update it.",
      );
      return false;
    }

    const updatedScheme = mapSchemeForApp(data);
    const selectedIndex = schemes.findIndex((scheme) => scheme.id === schemeId);
    setSchemes((currentSchemes) => upsertScheme(currentSchemes, updatedScheme));

    if (selectedIndex === schemeSelectedState) {
      schemeSelected(selectedIndex, updatedScheme.scheme);
    }

    toast.success("Scheme updated.", { className: "notifier_bg" });
    return true;
  };

  const deleteScheme = async (schemeId) => {
    if (schemeId == null) {
      toast.error("Could not identify the scheme to delete.");
      return false;
    }

    if (!user?.id) {
      toast.error("Sign in to delete this scheme.");
      return false;
    }

    let data;
    let error;
    try {
      ({ data, error } = await supabase
        .from("members_schemes")
        .delete()
        .eq("id", schemeId)
        .select("id")
        .maybeSingle());
    } catch (requestError) {
      console.error("Error deleting scheme from Supabase:", requestError);
      toast.error("Could not delete scheme. Please try again.");
      return false;
    }

    if (error) {
      console.error("Error deleting scheme from Supabase:", error);
      toast.error("Could not delete scheme. Please try again.");
      return false;
    }

    if (!data) {
      toast.error(
        "Scheme not found or you do not have permission to delete it.",
      );
      return false;
    }

    const deletedIndex = schemes.findIndex((scheme) => scheme.id === schemeId);
    const selectedSchemeId = schemes[schemeSelectedState]?.id;
    const updatedSchemes = schemes.filter((scheme) => scheme.id !== schemeId);
    setSchemes(updatedSchemes);

    if (selectedSchemeId === schemeId) {
      const nextIndex = Math.min(deletedIndex, updatedSchemes.length - 1);
      schemeSelected(nextIndex, updatedSchemes[nextIndex]?.scheme || "");
    } else if (deletedIndex >= 0 && schemeSelectedState > deletedIndex) {
      schemeSelected(
        schemeSelectedState - 1,
        updatedSchemes[schemeSelectedState - 1]?.scheme || "",
      );
    }

    toast.success("Scheme deleted.", { className: "notifier_bg" });
    return true;
  };

  useEffect(() => {
    let isActive = true;
    let schemeSubscription = null;

    async function fetchUserSchemesData() {
      try {
        await completeEmailSignup(
          user,
          setSchemeSelectedState,
          setSelectedSchemeName,
        );

        if (!isActive) return;

        const { data, error } = await supabase
          .from("members_schemes")
          .select("*")
          .eq("member_id", user.id);

        if (!isActive) return;
        if (error) {
          console.error("Error fetching table data:", error);
        } else {
          const fetchedSchemes = data || [];
          const mappedSchemes = fetchedSchemes.map(mapSchemeForApp);
          setSchemes(mappedSchemes);

          let savedSchemeName = "";
          let savedSchemeIndex = 0;
          try {
            savedSchemeName =
              JSON.parse(localStorage.getItem("selected-scheme-name")) || "";
            savedSchemeIndex = JSON.parse(
              localStorage.getItem("selected-scheme"),
            );
          } catch {
            savedSchemeName = "";
            savedSchemeIndex = 0;
          }

          const restoredIndex = savedSchemeName
            ? mappedSchemes.findIndex(
                (scheme) => scheme.scheme === savedSchemeName,
              )
            : -1;
          const fallbackIndex =
            Number.isInteger(savedSchemeIndex) &&
            savedSchemeIndex >= 0 &&
            savedSchemeIndex < mappedSchemes.length
              ? savedSchemeIndex
              : 0;
          const nextIndex =
            restoredIndex >= 0
              ? restoredIndex
              : mappedSchemes.length > 0
                ? fallbackIndex
                : -1;

          schemeSelected(nextIndex, mappedSchemes[nextIndex]?.scheme || "");
        }

        if (!isActive) return;
        schemeSubscription = supabase
          .channel(`dash-schemes-realtime-${crypto.randomUUID()}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "members_schemes",
              filter: `user_id=eq.${user.id}`,
            },
            (payload) => {
              if (!isActive) return;
              if (payload.eventType === "INSERT") {
                setSchemes((prev) =>
                  upsertScheme(prev, mapSchemeForApp(payload.new)),
                );
              } else if (payload.eventType === "DELETE") {
                setSchemes((prev) => removeSchemeRow(prev, payload.old));
              } else if (payload.eventType === "UPDATE") {
                setSchemes((prev) =>
                  upsertScheme(prev, mapSchemeForApp(payload.new)),
                );
              }
            },
          )
          .subscribe();
      } catch (error) {
        if (isActive) {
          console.error("Could not load schemes:", error);
        }
      }
    }

    if (!user?.id) {
      return () => {
        isActive = false;
      };
    }

    fetchUserSchemesData();

    return () => {
      isActive = false;
      if (schemeSubscription) {
        supabase.removeChannel(schemeSubscription);
      }
    };
  }, [user]);

  const dashboardProps = {
    schemeLoadBtn,
    isOpen,
    setIsOpen,
    toggleMenu,
    overlayer,
    setOverlayer,
    toggleState,
    setToggleState,
    toggleMobileState,
    settoggleMobileState,
    activeTab,
    toggleTabMobile,
    selectedSchemeName,
    openCalender,
    formattedDate,
    dateMode,
    asOfDate: value,
    isProjectedDate,
    projectedContributions,
    asOfFinancialData,
    schemes,
    setSchemes,
    isAddSchemeModal,
    setAddSchemeModal,
    newScheme,
    setNewScheme,
    newSchemeAmount,
    setNewSchemeAmount,
    newSchemeStartingBal,
    setNewSchemeStartingBal,
    newSchemeDate,
    setNewSchemeDate,
    newSchemeYear,
    setNewSchemeYear,
    handleSchemeNameInputChange,
    handleSchemeAmountInputChange,
    handleSchemeStartingBalInputChange,
    handleSchemeDateInputChange,
    handleSchemeYearInputChange,
    saveScheme,
    updateScheme,
    deleteScheme,
    schemeSelected,
    schemeSelectedState,
    setSchemeSelectedState,
    handleConfirmPayment,
    totalSpentThisMonth,
    financialData,
    netDifference,
    totalSchemeYearlyContribution,
    totalSchemeMonthlyContribution,
    yearlyTarget,
    monthlyTarget,
    totalCash,
    totalEFT,
    totalOther,
    members: membersWithPayments,
    getMemberStatus,
    allMembers,
    filteredMembers,
    membersBehindStatus,
    getMemberArrears,
    LatestTransactions,
    logDetails,
    setLogDetailsModal,
    logDetailsModal,
    setLogDetailsMemberName,
    setLogDetailsDate,
    setLogDetailsDescription,
    setLogDetailsAmount,
    setLogDetailsMethod,
    setLogDetailsOccuredPeriod,
    setLogDetailsJoinedDate,
    logDetailsMemberName,
    logDetailsDate,
    logDetailsDescription,
    logDetailsAmount,
    logDetailsMethod,
    logDetailsOccuredPeriod,
    logDetailsJoinedDate,
    logDetailsModalWithValues,
    currentActivity,
    previousActivity,
    hasValue,
    formatAmount,
    formatDate,
    latestTransactionsForSelectedScheme,
    setMembers,
    searchState,
    setSearchState,
    payingMember,
    setPayingMember,
    accordionData,
    saveMember,
    addMore,
    newMember,
    setNewMember,
    isAddMember,
    setIsAddMember,
    setPaymentMethod,
    toast,
    setLatestTransactions,
    updateMember,
    isEditMember,
    setIsEditMember,
    newExpenses,
    setExpenses,
    filteredExpenses,
    selectedMonth,
    setSelectedMonth,
    selectedCat,
    setSelectedCat,
    payments,
    setPayments,
    totalTransactionsThisMonth,
    totalSpentThisYear,
    totalTransactionsThisYear,
    topCategory,
    topCategoryAmount,
    topCategoryPercentage,
    totalSpentForRefundsAndCredits,
    totalTransactionsForRefundsAndCredits,
    dash_schemes,
    member_users,
  };

  useEffect(() => {
    let active = true;
    let authStateReceived = false;
    const updateAuthenticatedUser = (nextUser) => {
      const nextUserId = nextUser?.id ?? null;
      if (activeAuthUserId.current !== nextUserId) {
        activeAuthUserId.current = nextUserId;
        setSchemes([]);
        if (nextUserId == null) {
          schemeSelected(-1, "");
        }
      }
      setUser(nextUser);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      authStateReceived = true;
      updateAuthenticatedUser(session?.user ?? null);
      setAuthLoading(false);

      if (event === "SIGNED_IN" && session?.user?.email_confirmed_at) {
        window.setTimeout(async () => {
          try {
            const {
              data: { user: verifiedUser },
              error: verificationError,
            } = await supabase.auth.getUser();

            if (verificationError) {
              console.error(
                "Could not validate the signed-in user before setup:",
                verificationError.message,
              );
              return;
            }

            if (verifiedUser?.id === session.user.id) {
              await completeEmailSignup(
                verifiedUser,
                setSchemeSelectedState,
                setSelectedSchemeName,
              );
            }
          } catch (error) {
            console.error("Could not complete the verified signup:", error);
            toast.error(
              error instanceof Error
                ? error.message
                : "Could not finish setting up your account.",
            );
          }
        }, 0);
      }
    });

    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!active) return;

        const session = data.session;
        if (!authStateReceived) {
          updateAuthenticatedUser(session?.user ?? null);
          setAuthLoading(false);
        }

        if (error) {
          console.error(
            "Could not restore the current Supabase session:",
            error.message,
          );
          return;
        }

        if (session?.user) {
          const {
            data: { user: verifiedUser },
            error: userError,
          } = await supabase.auth.getUser();
          if (!active) return;

          if (userError) {
            if (
              userError.status !== 403 &&
              !userError.message.includes(
                "User from sub claim in JWT does not exist",
              )
            ) {
              console.error(
                "Could not validate the current Supabase session:",
                userError.message,
              );
              return;
            }

            const { data: currentSessionData } =
              await supabase.auth.getSession();
            if (currentSessionData.session?.user.id !== session.user.id) return;

            const { error: signOutError } = await supabase.auth.signOut({
              scope: "local",
            });
            if (signOutError) {
              console.error(
                "Could not clear the invalid local session:",
                signOutError.message,
              );
            }
            updateAuthenticatedUser(null);
            return;
          }

          if (verifiedUser?.id !== session.user.id) return;

          if (verifiedUser.email_confirmed_at) {
            completeEmailSignup(
              verifiedUser,
              setSchemeSelectedState,
              setSelectedSchemeName,
            ).catch((profileError) => {
              console.error(
                "Could not complete the verified signup:",
                profileError,
              );
              toast.error(
                profileError instanceof Error
                  ? profileError.message
                  : "Could not finish setting up your account.",
              );
            });
          }
        }
      })
      .catch((error) => {
        if (!active) return;
        console.error(
          "Could not validate the current Supabase session:",
          error,
        );
        setAuthLoading(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const userId = user?.id;
  useEffect(() => {
    let active = true;
    let initialLoadComplete = false;
    let dataChannel;
    const queuedExpenseChanges = [];
    const queuedPaymentChanges = [];

    const handleExpenseChange = (payload) => {
      if (!active) return;
      if (!initialLoadComplete) {
        queuedExpenseChanges.push(payload);
        return;
      }

      setExpenses((current) =>
        applyExpenseRealtimeChange(current, payload, selectedSchemeName),
      );
      setPayments((current) =>
        applyExpenseRealtimeChange(current, payload, selectedSchemeName),
      );
      setLatestTransactions((current) =>
        applyExpenseActivityRealtimeChange(
          current,
          payload,
          selectedSchemeName,
        ),
      );
    };

    const handlePaymentChange = (payload) => {
      if (!active) return;
      if (!initialLoadComplete) {
        queuedPaymentChanges.push(payload);
        return;
      }

      setSchemePaymentRows((currentRows) =>
        applyPaymentRowRealtimeChange(currentRows, payload),
      );
      setLatestTransactions((current) =>
        applyPaymentRealtimeChange(current, payload, selectedSchemeName),
      );
    };

    const fetchQuery = async (query) => {
      try {
        return await query;
      } catch (error) {
        return { data: null, error };
      }
    };

    const fetchSchemeData = async () => {
      if (!userId || !selectedSchemeName) {
        setExpenses([]);
        setPayments([]);
        setSchemePaymentRows([]);
        setLatestTransactions([]);
        initialLoadComplete = true;
        return;
      }

      setExpenses([]);
      setPayments([]);
      setSchemePaymentRows([]);
      setLatestTransactions([]);

      try {
        dataChannel = supabase
          .channel(`scheme-data-${userId}-${crypto.randomUUID()}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "schemes_expenses",
              filter: `member_id=eq.${userId}`,
            },
            handleExpenseChange,
          )
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "schemes_transactions",
              filter: `member_id=eq.${userId}`,
            },
            handlePaymentChange,
          )
          .subscribe((status, error) => {
            if (
              active &&
              (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
            ) {
              console.error("Could not subscribe to live scheme data:", error);
              toast.error("Live expense and payment updates are unavailable.");
            }
          });
      } catch (error) {
        console.error("Could not subscribe to live scheme data:", error);
        toast.error("Live expense and payment updates are unavailable.");
      }

      try {
        const [expenseResult, paymentResult] = await Promise.all([
          fetchQuery(
            supabase
              .from("schemes_expenses")
              .select("*")
              .eq("member_id", userId)
              .eq("scheme", selectedSchemeName)
              .order("created_at", { ascending: false }),
          ),
          fetchQuery(
            supabase
              .from("schemes_transactions")
              .select("*")
              .eq("member_id", userId)
              .order("created_at", { ascending: false }),
          ),
        ]);

        if (!active) return;

        let expenseRows = [];
        if (expenseResult.error) {
          console.error("Could not load scheme expenses:", expenseResult.error);
          toast.error("Could not load expenses. Please try again.");
        } else {
          expenseRows = expenseResult.data ?? [];
        }
        let fetchedExpenses = expenseRows.map(mapSchemeExpense);

        let paymentRows = [];
        if (paymentResult.error) {
          console.error(
            "Could not load scheme payments:",
            paymentResult.error,
          );
          toast.error("Could not load payments. Please try again.");
        } else {
          paymentRows = paymentResult.data ?? [];
        }

        const reconciledPaymentRows = queuedPaymentChanges.reduce(
          applyPaymentRowRealtimeChange,
          paymentRows,
        );
        if (paymentResult.error) {
          if (queuedPaymentChanges.length > 0) {
            setSchemePaymentRows((currentRows) =>
              queuedPaymentChanges.reduce(
                applyPaymentRowRealtimeChange,
                currentRows,
              ),
            );
          }
        } else {
          setSchemePaymentRows(reconciledPaymentRows);
        }

        let fetchedPayments = paymentRows
          .map(mapSchemePayment)
          .filter(
            (payment) => payment.transactionScheme === selectedSchemeName,
          );
        let latestTransactions = [
          ...fetchedPayments,
          ...expenseRows.map(mapExpenseActivity),
        ];

        fetchedExpenses = queuedExpenseChanges.reduce(
          (expenses, payload) =>
            applyExpenseRealtimeChange(
              expenses,
              payload,
              selectedSchemeName,
            ),
          fetchedExpenses,
        );
        latestTransactions = queuedExpenseChanges.reduce(
          (transactions, payload) =>
            applyExpenseActivityRealtimeChange(
              transactions,
              payload,
              selectedSchemeName,
            ),
          latestTransactions,
        );
        latestTransactions = queuedPaymentChanges.reduce(
          (transactions, payload) =>
            applyPaymentRealtimeChange(
              transactions,
              payload,
              selectedSchemeName,
            ),
          latestTransactions,
        );

        setExpenses(fetchedExpenses);
        setPayments(fetchedExpenses);
        initialLoadComplete = true;
        setLatestTransactions((current) => {
          const currentSchemeActivities = current.filter(
            (transaction) =>
              transaction.transactionScheme === selectedSchemeName,
          );
          return currentSchemeActivities
            .reduce(upsertDatabaseRow, latestTransactions)
            .sort(
              (first, second) =>
                getActivityTimestamp(second) - getActivityTimestamp(first),
            );
        });
      } catch (error) {
        if (!active) return;
        console.error("Could not load scheme data:", error);
        toast.error("Could not load expenses and payments. Please try again.");

        const fetchedExpenses = queuedExpenseChanges.reduce(
          (expenses, payload) =>
            applyExpenseRealtimeChange(
              expenses,
              payload,
              selectedSchemeName,
            ),
          [],
        );
        const fetchedActivities = queuedExpenseChanges.reduce(
          (transactions, payload) =>
            applyExpenseActivityRealtimeChange(
              transactions,
              payload,
              selectedSchemeName,
            ),
          [],
        );
        setSchemePaymentRows((currentRows) =>
          queuedPaymentChanges.reduce(
            applyPaymentRowRealtimeChange,
            currentRows,
          ),
        );
        const latestTransactions = queuedPaymentChanges.reduce(
          (transactions, payload) =>
            applyPaymentRealtimeChange(
              transactions,
              payload,
              selectedSchemeName,
            ),
          fetchedActivities,
        );

        setExpenses(fetchedExpenses);
        setPayments(fetchedExpenses);
        initialLoadComplete = true;
        setLatestTransactions((current) =>
          current
            .filter(
              (transaction) =>
                transaction.transactionScheme === selectedSchemeName,
            )
            .reduce(upsertDatabaseRow, latestTransactions),
        );
      }
    };

    fetchSchemeData();

    return () => {
      active = false;
      if (dataChannel) {
        supabase.removeChannel(dataChannel);
      }
    };
  }, [userId, selectedSchemeName]);

  //calender animation
  useGSAP(
    () => {
      if (!calender_ref.current) return;

      gsap.fromTo(
        calender_ref.current,
        { opacity: 0, y: 80, scale: 0.78 },
        { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: "ease.out" },
      );
    },
    { dependencies: [calenderState] },
  );

  const selectedSchemeStartDate = toLocalDateInputValue(
    schemes.find((scheme) => scheme.scheme === selectedSchemeName)?.date,
  );
  const calendarMinDate = /^\d{4}-\d{2}-\d{2}$/.test(selectedSchemeStartDate)
    ? new Date(`${selectedSchemeStartDate}T00:00:00`)
    : undefined;

  return (
    <BrowserRouter>
      <PasswordRecoveryRedirect />
      {/* Calendar Overlay */}
      {calenderState && (
        <div
          className="fixed top-0 left-0 w-screen h-screen bg-black/70 z-999999"
          onClick={() => setCalenderState(false)}
        >
          <div className="absolute right-3 top-3 text-white text-xl flex gap-2  transition-all duration-300 items-center font-semibold cursor-pointer">
            <span>&times;</span>{" "}
            <span className="no-underline hover:underline underline-offset-4">
              Close
            </span>{" "}
          </div>
          <div
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-1/8 left-1/2 -translate-x-1/2 -translate-y-1/8 flex flex-col gap-25 items-center"
            ref={calender_ref}
          >
            <div className="flex flex-col gap-2">
              <h1 className="flex items-center gap-3 text-white font-bold text-[clamp(1.5rem,3vw+0.75rem,2.625rem)] leading-tight">
                <i
                  className="fa-solid fa-calendar-days shrink-0"
                  aria-hidden="true"
                ></i>
                <span>Select a date to view past and projected data</span>
              </h1>
              <p className="flex gap-2 text-xs md:text-sm text-slate-300 mt-2 w-80 md:w-full">
                <i
                  className="fa-solid fa-circle-info shrink-0"
                  aria-hidden="true"
                ></i>
                Note:
                <span className="w-100">
                  You can only view data from the date the scheme was created
                  onward.
                </span>
              </p>
            </div>

            <Calendar
              onChange={onChange}
              value={value}
              minDate={calendarMinDate}
              calenderState={calenderState}
              setCalenderState={setCalenderState}
            />
          </div>
        </div>
      )}

      <Toaster />

      <NavigationTransition>
      <Routes>
        <Route
          path="/"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : user ? (
              <Navigate to="/Dashboard" replace />
            ) : (
              <HomePage />
            )
          }
        />

        <Route
          path="/Signup"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : user ? (
              <Navigate to="/Dashboard" replace />
            ) : (
              <Signup
                setSchemeSelectedState={setSchemeSelectedState}
                setSelectedSchemeName={setSelectedSchemeName}
              />
            )
          }
        />
        <Route
          path="/Signin"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : user ? (
              <Navigate to="/Dashboard" replace />
            ) : (
              <Signin />
            )
          }
        />
        <Route path="/Privacy" element={<Privacy />} />
        <Route
          path="/Terms_and_Conditions"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : (
              <Terms_and_Conditions />
            )
          }
        />
        <Route
          path="/Dashboard"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : user ? (
              <System dashboardProps={dashboardProps} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/UpdatePassword"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : (
              <UpdatePassword />
            )
          }
        />
        <Route
          path="/Pricing"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : (
              <Pricing />
            )
          }
        />
        <Route
          path="/Help"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : (
              <Help />
            )
          }
        />
        <Route
          path="/FAQ"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : (
              <Faq />
            )
          }
        />
        <Route
          path="/About_us"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : (
              <About_us />
            )
          }
        />
        <Route
          path="/Payments"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : (
              <Payments />
            )
          }
        />
        <Route
          path="/Checkout"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : (
              <Checkout />
            )
          }
        />
        <Route
          path="/Confirm_Email"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : (
              <Confirm_Email />
            )
          }
        />
        <Route
          path="*"
          element={
            authLoading ? (
              <div className="min-h-screen bg-[#1E1E1E]" />
            ) : (
              <Navigate to={user ? "/Dashboard" : "/"} replace />
            )
          }
        />
      </Routes>
      </NavigationTransition>
    </BrowserRouter>
  );
}

export default App;

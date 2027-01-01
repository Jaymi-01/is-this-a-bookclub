"use client";

import { useState, useEffect, useCallback } from "react";
import { greetings } from "@/lib/seasons";
import { useBookStore } from "@/lib/store";
import { auth, db } from "@/lib/firebase";
import { Book } from "@/lib/data";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  setPersistence,
  browserSessionPersistence,
  User,
} from "firebase/auth";
import {
  BookOpen,
  Calendar,
  Plus,
  FloppyDisk,
  Archive,
  TrendUp,
  Users,
  WhatsappLogo,
  Envelope,
  CircleNotch,
  Download,
  Camera,
  PencilLine,
  Trash,
  DotsSix,
  CaretLeft,
  CaretRight,
  Sparkle,
} from "@phosphor-icons/react";
import { AdminLogin } from "./AdminLogin";
import {
  distinctEmails,
  registrationDay,
  registrationSheets,
  type Registration,
} from "@/lib/registrations";
import { Dashboard } from "./Dashboard";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  deleteDoc,
  doc,
  addDoc,
  serverTimestamp,
  QuerySnapshot,
  DocumentData,
  QueryDocumentSnapshot,
} from "firebase/firestore";
import {
  motion,
  AnimatePresence,
  Reorder,
  useDragControls,
} from "motion/react";

import { toast } from "sonner";

interface Submission extends Registration {
  id: string;
}

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  // SECURITY: Honeypot and Rate Limiting
  const [honeypot, setHoneypot] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldown, setCooldown] = useState(0);

  const {
    currentBook,
    setCurrentBook,
    currentBook2,
    setCurrentBook2,
    pastBooks,
    setPastBooks,
    addPastBook,
    meetingDate,
    setMeetingDate,
    badgeText,
    setBadgeText,
    booksFinished,
    setBooksFinished,
    activeMembers,
    setActiveMembers,
    communityImage,
    setCommunityImage,
    activeTheme,
    setActiveTheme,
    festiveGreeting,
    activeBooksCount,
    setActiveBooksCount,
    init,
  } = useBookStore();

  const [bookForm, setBookForm] = useState({ ...currentBook });
  const [bookForm2, setBookForm2] = useState({ ...currentBook2 });
  const [archivingBookNumber, setArchivingBookNumber] = useState<1 | 2 | null>(
    null,
  );
  const [currentBadge, setCurrentBadge] = useState(badgeText);
  const [finishedCount, setFinishedCount] = useState(booksFinished);
  const [membersCount, setMembersCount] = useState(activeMembers);
  const [communityImageUrl, setCommunityImageUrl] = useState(communityImage);
  const [localActiveTheme, setLocalActiveTheme] = useState(activeTheme);
  const [localFestiveGreeting, setLocalFestiveGreeting] =
    useState(festiveGreeting);

  const [pastBookForm, setPastBookForm] = useState({
    title: "",
    author: "",
    cover: "",
    summary: "",
    rating: 5,
    dateRead: "Feb 2026",
  });
  const [pastBookErrors, setPastBookErrors] = useState<Record<string, string>>(
    {},
  );

  const validatePastBook = () => {
    const errors: Record<string, string> = {};
    if (!pastBookForm.title.trim()) {
      errors.title = "Title is required";
    }
    if (!pastBookForm.author.trim()) {
      errors.author = "Author is required";
    }
    if (!pastBookForm.cover.trim()) {
      errors.cover = "Cover URL is required";
    } else if (!/^https?:\/\/.+/i.test(pastBookForm.cover.trim())) {
      errors.cover = "Must be a valid URL starting with http:// or https://";
    }
    if (!pastBookForm.dateRead.trim()) {
      errors.dateRead = "Month is required";
    }
    if (pastBookForm.rating === undefined || isNaN(pastBookForm.rating)) {
      errors.rating = "Rating is required";
    } else if (pastBookForm.rating < 0 || pastBookForm.rating > 5) {
      errors.rating = "Rating must be between 0 and 5";
    }
    if (!pastBookForm.summary.trim()) {
      errors.summary = "Summary is required";
    } else if (pastBookForm.summary.trim().length < 10) {
      errors.summary = "Summary must be at least 10 characters";
    }
    setPastBookErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [editBookForm, setEditBookForm] = useState<Book | null>(null);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [archiveForm, setArchiveForm] = useState<Book | null>(null);

  const [customMeetingDate, setCustomMeetingDate] = useState(meetingDate);
  const [exporting, setExporting] = useState(false);
  const [requestSearch, setRequestSearch] = useState("");
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [deleteConfirmData, setDeleteConfirmData] = useState<{
    id: string;
    email: string;
  } | null>(null);

  const [localPastBooks, setLocalPastBooks] = useState<Book[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const totalPages = Math.ceil(localPastBooks.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = localPastBooks.slice(indexOfFirstItem, indexOfLastItem);

  useEffect(() => {
    setLocalPastBooks(pastBooks);
  }, [pastBooks]);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [localPastBooks.length, totalPages, currentPage]);

  const handlePageReorder = (newPagedOrder: Book[]) => {
    const updated = [...localPastBooks];
    updated.splice(indexOfFirstItem, newPagedOrder.length, ...newPagedOrder);
    setLocalPastBooks(updated);
  };

  const handleDragEnd = async () => {
    try {
      await setPastBooks(localPastBooks);
      toast.success("Archive order updated!");
      logActivity("REORDER_ARCHIVE", `Reordered past books`);
    } catch (error: unknown) {
      const e = error as Error;
      toast.error(`Failed to save order: ${e.message}`);
    }
  };

  const handleDeleteRequest = async (id: string, email: string) => {
    setLoadingAction(`delete-${id}`);
    try {
      await deleteDoc(doc(db, "submissions", id));
      toast.success("Request deleted successfully");
      logActivity("DELETE_REQUEST", email);
    } catch (error: unknown) {
      const e = error as Error;
      toast.error(e.message);
    } finally {
      setLoadingAction(null);
      setDeleteConfirmData(null);
    }
  };

  const initCallback = useCallback(() => {
    init();
  }, [init]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthLoading(false);
      if (u) initCallback();
    });
    return () => {
      unsub();
      signOut(auth);
    };
  }, [initCallback]);

  useEffect(() => {
    setBookForm({ ...currentBook });
  }, [currentBook]);

  useEffect(() => {
    setBookForm2({ ...currentBook2 });
  }, [currentBook2]);

  useEffect(() => {
    setCurrentBadge(badgeText);
  }, [badgeText]);

  useEffect(() => {
    setFinishedCount(booksFinished);
  }, [booksFinished]);

  useEffect(() => {
    setMembersCount(activeMembers);
  }, [activeMembers]);

  useEffect(() => {
    setCommunityImageUrl(communityImage);
  }, [communityImage]);

  useEffect(() => {
    setCustomMeetingDate(meetingDate);
  }, [meetingDate]);

  useEffect(() => {
    setLocalActiveTheme(activeTheme);
  }, [activeTheme]);

  useEffect(() => {
    setLocalFestiveGreeting(festiveGreeting);
  }, [festiveGreeting]);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "submissions"),
      orderBy("createdAt", "desc"),
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot: QuerySnapshot<DocumentData>) => {
        setSubmissions(
          snapshot.docs.map(
            (d: QueryDocumentSnapshot<DocumentData>) =>
              ({ id: d.id, ...d.data() }) as Submission,
          ),
        );
      },
    );
    return () => unsubscribe();
  }, [user]);

  // SECURITY: Activity Logger
  const logActivity = async (action: string, details: string) => {
    try {
      await addDoc(collection(db, "activityLogs"), {
        admin: auth.currentUser?.email,
        action,
        details,
        timestamp: serverTimestamp(),
      });
    } catch (e) {
      console.error("Audit log failed", e);
    }
  };

  const matchingRequests = submissions.filter(({ name, email }) =>
    [name, email].some((value) =>
      value?.toLowerCase().includes(requestSearch.trim().toLowerCase()),
    ),
  );

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (honeypot) return;

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    if (cooldown > Date.now()) {
      toast.error(
        `Locked. Try again in ${Math.ceil((cooldown - Date.now()) / 1000)}s`,
      );
      return;
    }

    setIsLoggingIn(true);
    try {
      await setPersistence(auth, browserSessionPersistence);
      await signInWithEmailAndPassword(auth, email, password);
      setFailedAttempts(0);
      toast.success("Authorized");
      logActivity("LOGIN", "Admin logged in successfully");
    } catch {
      const attempts = failedAttempts + 1;
      setFailedAttempts(attempts);
      if (attempts >= 3) {
        setCooldown(Date.now() + 60000);
        toast.error("Security Lockout: 1 minute.");
      } else {
        toast.error("Invalid credentials.");
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleUpdateCurrent1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAction("spotlight1");
    try {
      await setCurrentBook(bookForm);
      toast.success("Spotlight Book One updated!");
      logActivity("UPDATE_SPOTLIGHT_1", `Changed book 1 to: ${bookForm.title}`);
    } catch (error: unknown) {
      const e = error as Error;
      toast.error(`Error: ${e.message}`);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleUpdateCurrent2 = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAction("spotlight2");
    try {
      await setCurrentBook2(bookForm2);
      toast.success("Spotlight Book Two updated!");
      logActivity(
        "UPDATE_SPOTLIGHT_2",
        `Changed book 2 to: ${bookForm2.title}`,
      );
    } catch (error: unknown) {
      const e = error as Error;
      toast.error(`Error: ${e.message}`);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleUpdateBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAction("badge");
    try {
      await setBadgeText(currentBadge);
      toast.success("Badge updated!");
      logActivity("UPDATE_BADGE", `Changed badge text to: ${currentBadge}`);
    } catch (error: unknown) {
      const e = error as Error;
      toast.error(`Error: ${e.message}`);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleUpdateStats = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAction("stats");
    try {
      await setBooksFinished(finishedCount);
      await setActiveMembers(membersCount);
      toast.success("Stats updated!");
      logActivity(
        "UPDATE_STATS",
        `Books: ${finishedCount}, Members: ${membersCount}`,
      );
    } catch (error: unknown) {
      const e = error as Error;
      toast.error(`Error: ${e.message}`);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleUpdateTimer = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAction("timer");
    try {
      await setMeetingDate(customMeetingDate);
      toast.success("Timer updated!");
      logActivity("UPDATE_TIMER", `Set next meeting to: ${customMeetingDate}`);
    } catch (error: unknown) {
      const e = error as Error;
      toast.error(`Error: ${e.message}`);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleUpdateFestive = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAction("festive");
    try {
      await setActiveTheme(localActiveTheme, localFestiveGreeting);
      toast.success("Theme settings saved!");
      logActivity(
        "UPDATE_THEME",
        `Theme: ${localActiveTheme}, Greeting: ${localFestiveGreeting}`,
      );
    } catch (error: unknown) {
      const e = error as Error;
      toast.error(`Error: ${e.message}`);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleUpdateCommunityImage = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAction("community");
    try {
      await setCommunityImage(communityImageUrl);
      toast.success("Community vibe updated!");
      logActivity("UPDATE_COMMUNITY_IMAGE", "Changed community group photo");
    } catch (error: unknown) {
      const e = error as Error;
      toast.error(`Error: ${e.message}`);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleOpenArchiveModal = (bookNumber: 1 | 2) => {
    const targetBook = bookNumber === 1 ? currentBook : currentBook2;
    setArchiveForm({
      id: Math.random().toString(),
      title: targetBook.title,
      author: targetBook.author,
      cover: targetBook.cover,
      dateRead: new Date().toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      }),
      rating: 4.5,
      summary: "Completed Pick.",
    });
    setArchivingBookNumber(bookNumber);
    setIsArchiveModalOpen(true);
  };

  const handleConfirmArchive = async () => {
    if (!archiveForm || !archivingBookNumber) return;
    setLoadingAction("archiving");
    try {
      const ratingVal = isNaN(archiveForm.rating ?? 0) ? 0 : archiveForm.rating;
      await addPastBook({ ...archiveForm, rating: ratingVal });

      const tbdBook = {
        id: archivingBookNumber === 1 ? "current" : "current2",
        title: archivingBookNumber === 1 ? "Next Pick TBD" : "Second Pick TBD",
        author: "TBD",
        cover:
          archivingBookNumber === 1
            ? "https://placehold.co/400x600?text=ITABC+Next+Pick"
            : "https://placehold.co/400x600?text=ITABC+Second+Pick",
      };

      if (archivingBookNumber === 1) {
        await setCurrentBook(tbdBook);
      } else {
        await setCurrentBook2(tbdBook);
      }

      toast.success("Archived!");
      logActivity("ARCHIVE_BOOK", `Archived: ${archiveForm.title}`);
      setIsArchiveModalOpen(false);
      setArchiveForm(null);
      setArchivingBookNumber(null);
    } catch (error: unknown) {
      const e = error as Error;
      toast.error(`Error: ${e.message}`);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDeletePastBook = async (id: string) => {
    if (window.confirm("Delete this book from archive?")) {
      setLoadingAction(`delete-past-${id}`);
      try {
        const updatedBooks = pastBooks.filter((b) => b.id !== id);
        await setPastBooks(updatedBooks);
        toast.success("Book removed from archive");
        logActivity("DELETE_PAST_BOOK", `Removed book ID: ${id}`);
      } catch (error: unknown) {
        const e = error as Error;
        toast.error(`Error: ${e.message}`);
      } finally {
        setLoadingAction(null);
      }
    }
  };

  const handleStartEdit = (book: Book) => {
    setEditingBookId(book.id);
    setEditBookForm({ ...book });
  };

  const handleCancelEdit = () => {
    setEditingBookId(null);
    setEditBookForm(null);
  };

  const handleUpdatePastBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBookId || !editBookForm) return;
    setLoadingAction(`update-past-${editingBookId}`);
    try {
      const updatedBooks = pastBooks.map((b) => {
        if (b.id === editingBookId) {
          const ratingVal = isNaN(editBookForm.rating ?? 0)
            ? 0
            : editBookForm.rating;
          return { ...editBookForm, rating: ratingVal };
        }
        return b;
      });
      await setPastBooks(updatedBooks);
      toast.success("Book updated!");
      logActivity("UPDATE_PAST_BOOK", `Updated book: ${editBookForm.title}`);
      setEditingBookId(null);
      setEditBookForm(null);
    } catch (error: unknown) {
      const e = error as Error;
      toast.error(`Error: ${e.message}`);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDownloadExcel = async () => {
    if (!submissions.length || exporting) return;
    setExporting(true);
    try {
      const { default: writeExcelFile } =
        await import("write-excel-file/browser");
      await writeExcelFile(registrationSheets(submissions)).toFile(
        "ITABC_Registrations_" + registrationDay(new Date()) + ".xlsx",
      );
      void logActivity(
        "DOWNLOAD_XLSX",
        "Exported " + submissions.length + " saved requests",
      );
      toast.success("Registration workbook ready.");
    } catch {
      toast.error("Could not export the workbook. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  if (isAuthLoading)
    return (
      <main className="club grid min-h-dvh place-items-center bg-paper text-ink">
        <p role="status" className="flex items-center gap-3 font-serif">
          <CircleNotch
            aria-hidden
            className="motion-safe:animate-spin"
            size={22}
          />
          Loading admin access…
        </p>
      </main>
    );

  if (!user) {
    return (
      <AdminLogin
        onSubmit={handleLogin}
        busy={isLoggingIn}
        honeypot={honeypot}
        onHoneypotChange={setHoneypot}
      />
    );
  }

  return (
    <div className="club min-h-screen bg-paper pb-20 font-sans text-ink [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-rust [&_input]:min-w-0 [&_input]:transition-colors [&_input:focus]:border-ink [&_textarea]:font-sans [&_button:disabled]:cursor-not-allowed">
      <Dashboard
        members={activeMembers}
        finished={booksFinished}
        requestsCount={submissions.length}
        onLogout={handleLogout}
        reading={
          <>
            {/* Monthly Spotlight */}
            <section className="min-w-0 rounded-lg border border-rule bg-[#fffdf7] p-5 sm:p-8 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b-2 border-rule">
                <div className="flex items-center gap-3">
                  <div className="shrink-0 p-2.5 bg-panel text-rust rounded-lg">
                    <BookOpen size={24} weight="fill" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-serif font-normal">
                      Monthly picks
                    </h2>
                    <p className="text-xs font-semibold text-ink/75">
                      Choose what appears on the homepage.
                    </p>
                  </div>
                </div>

                {/* Toggle Selector for 1 vs 2 books */}
                <div className="inline-flex bg-paper p-1 rounded-lg border border-rule shrink-0 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => setActiveBooksCount(1)}
                    aria-pressed={activeBooksCount === 1}
                    className={`px-4 py-2 text-xs font-semibold  rounded-lg border transition-all ${
                      activeBooksCount === 1
                        ? "bg-ink text-paper border-rule "
                        : "border-transparent text-ink/60 hover:text-ink"
                    }`}
                  >
                    1 Book
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveBooksCount(2)}
                    aria-pressed={activeBooksCount === 2}
                    className={`px-4 py-2 text-xs font-semibold  rounded-lg border transition-all ${
                      activeBooksCount === 2
                        ? "bg-ink text-paper border-rule "
                        : "border-transparent text-ink/60 hover:text-ink"
                    }`}
                  >
                    2 Books
                  </button>
                </div>
              </div>

              <div className="space-y-8">
                {/* Book 1 Row */}
                <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center bg-paper/60 p-4 sm:p-6 rounded-lg border border-rule">
                  {/* Cover Thumbnail */}
                  <div className="w-16 h-24 shrink-0 bg-paper rounded-lg border border-rule overflow-hidden self-start lg:self-center">
                    {bookForm.cover ? (
                      <img
                        src={bookForm.cover}
                        alt="Book 1"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[8px] font-semibold text-ink/20">
                        No Cover
                      </div>
                    )}
                  </div>

                  {/* Form Inputs Grid */}
                  <form
                    onSubmit={handleUpdateCurrent1}
                    className="flex-1 min-w-0 w-full grid grid-cols-1 md:grid-cols-3 gap-4"
                  >
                    <div className="space-y-1">
                      <label
                        htmlFor="club-title-1"
                        className="text-xs font-semibold text-ink/75"
                      >
                        Title
                      </label>
                      <input
                        id="club-title-1"
                        value={bookForm.title}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, title: e.target.value })
                        }
                        className="w-full p-3 border border-rule rounded-lg bg-white font-semibold text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="club-author-2"
                        className="text-xs font-semibold text-ink/75"
                      >
                        Author
                      </label>
                      <input
                        id="club-author-2"
                        value={bookForm.author}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, author: e.target.value })
                        }
                        className="w-full p-3 border border-rule rounded-lg bg-white font-semibold text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="club-cover-url-3"
                        className="text-xs font-semibold text-ink/75"
                      >
                        Cover URL
                      </label>
                      <input
                        id="club-cover-url-3"
                        value={bookForm.cover}
                        onChange={(e) =>
                          setBookForm({ ...bookForm, cover: e.target.value })
                        }
                        className="w-full p-3 border border-rule rounded-lg bg-white text-xs"
                        placeholder="Cover URL"
                      />
                    </div>

                    {/* Action Buttons Row */}
                    <div className="md:col-span-3 flex flex-wrap gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={loadingAction === "spotlight1"}
                        className="flex-1 md:flex-none px-6 py-2.5 bg-ink text-white font-semibold rounded-lg border border-rule transition-all text-xs disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {loadingAction === "spotlight1" ? (
                          <CircleNotch className="animate-spin" size={14} />
                        ) : (
                          "Update Book One"
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenArchiveModal(1)}
                        disabled={
                          loadingAction === "archiving" || isArchiveModalOpen
                        }
                        className="flex-1 md:flex-none px-6 py-2.5 bg-paper text-ink rounded-lg border border-rule font-semibold text-xs transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {loadingAction === "archiving" &&
                        archivingBookNumber === 1 ? (
                          <CircleNotch className="animate-spin" size={14} />
                        ) : (
                          <Archive weight="bold" size={14} />
                        )}
                        Archive Book One
                      </button>
                    </div>
                  </form>
                </div>

                {/* Book 2 Row */}
                {activeBooksCount === 2 && (
                  <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center bg-paper/60 p-4 sm:p-6 rounded-lg border border-rule">
                    {/* Cover Thumbnail */}
                    <div className="w-16 h-24 shrink-0 bg-paper rounded-lg border border-rule overflow-hidden self-start lg:self-center">
                      {bookForm2.cover ? (
                        <img
                          src={bookForm2.cover}
                          alt="Book 2"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[8px] font-semibold text-ink/20">
                          No Cover
                        </div>
                      )}
                    </div>

                    {/* Form Inputs Grid */}
                    <form
                      onSubmit={handleUpdateCurrent2}
                      className="flex-1 min-w-0 w-full grid grid-cols-1 md:grid-cols-3 gap-4"
                    >
                      <div className="space-y-1">
                        <label
                          htmlFor="club-title-4"
                          className="text-xs font-semibold text-ink/75"
                        >
                          Title
                        </label>
                        <input
                          id="club-title-4"
                          value={bookForm2.title}
                          onChange={(e) =>
                            setBookForm2({
                              ...bookForm2,
                              title: e.target.value,
                            })
                          }
                          className="w-full p-3 border border-rule rounded-lg bg-white font-semibold text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="club-author-5"
                          className="text-xs font-semibold text-ink/75"
                        >
                          Author
                        </label>
                        <input
                          id="club-author-5"
                          value={bookForm2.author}
                          onChange={(e) =>
                            setBookForm2({
                              ...bookForm2,
                              author: e.target.value,
                            })
                          }
                          className="w-full p-3 border border-rule rounded-lg bg-white font-semibold text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="club-cover-url-6"
                          className="text-xs font-semibold text-ink/75"
                        >
                          Cover URL
                        </label>
                        <input
                          id="club-cover-url-6"
                          value={bookForm2.cover}
                          onChange={(e) =>
                            setBookForm2({
                              ...bookForm2,
                              cover: e.target.value,
                            })
                          }
                          className="w-full p-3 border border-rule rounded-lg bg-white text-xs"
                          placeholder="Cover URL"
                        />
                      </div>

                      {/* Action Buttons Row */}
                      <div className="md:col-span-3 flex flex-wrap gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={loadingAction === "spotlight2"}
                          className="flex-1 md:flex-none px-6 py-2.5 bg-ink text-white font-semibold rounded-lg border border-rule transition-all text-xs disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {loadingAction === "spotlight2" ? (
                            <CircleNotch className="animate-spin" size={14} />
                          ) : (
                            "Update Book Two"
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenArchiveModal(2)}
                          disabled={
                            loadingAction === "archiving" || isArchiveModalOpen
                          }
                          className="flex-1 md:flex-none px-6 py-2.5 bg-paper text-ink rounded-lg border border-rule font-semibold text-xs transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {loadingAction === "archiving" &&
                          archivingBookNumber === 2 ? (
                            <CircleNotch className="animate-spin" size={14} />
                          ) : (
                            <Archive weight="bold" size={14} />
                          )}
                          Archive Book Two
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </section>
            {/* Badge & Timer */}
            <section className="min-w-0 rounded-lg border border-rule bg-[#fffdf7] p-5 sm:p-8 shadow-sm space-y-8">
              <form onSubmit={handleUpdateBadge} className="space-y-4">
                <div className="flex items-center gap-2 mb-2 font-serif font-normal">
                  <Plus size={18} /> Monthly pick label
                </div>
                <input
                  aria-label="Monthly pick label"
                  value={currentBadge}
                  onChange={(e) => setCurrentBadge(e.target.value)}
                  className="w-full p-3 border border-rule rounded-lg bg-paper font-semibold text-sm"
                />
                <button
                  type="submit"
                  disabled={!!loadingAction}
                  className="w-full bg-ink text-white font-semibold p-3 rounded-lg border border-rule text-xs disabled:opacity-50"
                >
                  {loadingAction === "badge" ? (
                    <CircleNotch className="animate-spin" size={20} />
                  ) : (
                    "Save label"
                  )}
                </button>
              </form>
              <form
                onSubmit={handleUpdateTimer}
                className="space-y-4 border-t-4 border-dashed border-rule pt-8"
              >
                <label
                  htmlFor="meeting-date"
                  className="flex items-center gap-2 mb-2 font-serif font-normal"
                >
                  <Calendar size={18} /> Next discussion (Lagos time, WAT)
                </label>
                <p className="text-sm">
                  Leave blank for the last Saturday of each month at 2 PM WAT.
                </p>
                <input
                  id="meeting-date"
                  type="datetime-local"
                  value={customMeetingDate}
                  onChange={(e) => setCustomMeetingDate(e.target.value)}
                  className="w-full p-3 border border-rule rounded-lg bg-paper font-semibold text-sm"
                />
                <button
                  type="submit"
                  disabled={!!loadingAction}
                  className="w-full bg-rust text-white font-semibold p-3 rounded-lg border border-rule text-xs disabled:opacity-50"
                >
                  {loadingAction === "timer" ? (
                    <CircleNotch className="animate-spin" size={20} />
                  ) : (
                    "Save discussion date"
                  )}
                </button>
              </form>
            </section>
          </>
        }
        archive={
          <>
            {/* Past reads */}
            <section className="min-w-0 rounded-lg border border-rule bg-[#fffdf7] p-5 sm:p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-8">
                <div className="shrink-0 p-2.5 bg-panel text-rust rounded-lg">
                  <Archive size={24} weight="fill" />
                </div>
                <div>
                  <h2 className="text-xl md:text-2xl font-serif font-normal">
                    Past reads
                  </h2>
                  <p className="text-xs md:text-xs font-semibold text-ink/75">
                    Drag to reorder, edit or remove books.
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                {localPastBooks.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-rule rounded-lg text-ink/75 font-semibold">
                    No books in archive yet.
                  </div>
                ) : (
                  <>
                    <Reorder.Group
                      axis="y"
                      values={currentItems}
                      onReorder={handlePageReorder}
                      className="space-y-6"
                    >
                      {currentItems.map((book) => (
                        <ReorderableBookItem
                          key={book.id}
                          book={book}
                          editingBookId={editingBookId}
                          editBookForm={editBookForm}
                          loadingAction={loadingAction}
                          onStartEdit={handleStartEdit}
                          onCancelEdit={handleCancelEdit}
                          onUpdatePastBook={handleUpdatePastBook}
                          onDeletePastBook={handleDeletePastBook}
                          setEditBookForm={setEditBookForm}
                          onDragEnd={handleDragEnd}
                        />
                      ))}
                    </Reorder.Group>

                    {totalPages > 1 && (
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-6 border-t-2 border-dashed border-rule">
                        <button
                          type="button"
                          aria-label="Previous archive page"
                          disabled={currentPage === 1}
                          onClick={() =>
                            setCurrentPage((prev) => Math.max(prev - 1, 1))
                          }
                          className="p-2.5 bg-white text-ink rounded-lg border border-rule transition-all disabled:opacity-50 flex items-center justify-center "
                        >
                          <CaretLeft size={16} weight="bold" />
                        </button>

                        {Array.from(
                          { length: totalPages },
                          (_, i) => i + 1,
                        ).map((page) => (
                          <button
                            key={page}
                            aria-current={
                              currentPage === page ? "page" : undefined
                            }
                            type="button"
                            onClick={() => setCurrentPage(page)}
                            className={`w-10 h-10 font-semibold rounded-lg border border-rule transition-all flex items-center justify-center ${
                              currentPage === page
                                ? "bg-ink text-white shadow-none translate-y-[2px]"
                                : "bg-white text-ink   "
                            }`}
                          >
                            {page}
                          </button>
                        ))}

                        <button
                          type="button"
                          aria-label="Next archive page"
                          disabled={currentPage === totalPages}
                          onClick={() =>
                            setCurrentPage((prev) =>
                              Math.min(prev + 1, totalPages),
                            )
                          }
                          className="p-2.5 bg-white text-ink rounded-lg border border-rule transition-all disabled:opacity-50 flex items-center justify-center "
                        >
                          <CaretRight size={16} weight="bold" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>
            {/* Add a past read */}
            <section className="min-w-0 rounded-lg border border-rule bg-[#fffdf7] p-5 sm:p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-8">
                <div className="shrink-0 p-2.5 bg-panel text-rust rounded-lg">
                  <Plus size={24} weight="bold" />
                </div>
                <h2 className="text-2xl font-serif font-normal">
                  Manual Archive Entry
                </h2>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!validatePastBook()) {
                    toast.error("Please fix the errors in the form.");
                    return;
                  }
                  setLoadingAction("manualArchive");
                  try {
                    const ratingVal = isNaN(pastBookForm.rating ?? 0)
                      ? 0
                      : pastBookForm.rating;
                    await addPastBook({
                      ...pastBookForm,
                      rating: ratingVal,
                      id: Math.random().toString(),
                    });
                    toast.success("Added!");
                    logActivity(
                      "MANUAL_ARCHIVE",
                      `Manually added: ${pastBookForm.title}`,
                    );
                    setPastBookForm({
                      title: "",
                      author: "",
                      cover: "",
                      summary: "",
                      rating: 5,
                      dateRead: "Feb 2026",
                    });
                    setPastBookErrors({});
                  } catch (error: unknown) {
                    const e = error as Error;
                    toast.error(`Error: ${e.message}`);
                  } finally {
                    setLoadingAction(null);
                  }
                }}
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                <div className="flex flex-col gap-1">
                  <input
                    placeholder="Title"
                    value={pastBookForm.title}
                    onChange={(e) => {
                      setPastBookForm({
                        ...pastBookForm,
                        title: e.target.value,
                      });
                      if (pastBookErrors.title)
                        setPastBookErrors({ ...pastBookErrors, title: "" });
                    }}
                    className="p-4 border border-rule rounded-lg bg-paper font-semibold"
                  />
                  {pastBookErrors.title && (
                    <span className="text-xs text-rust font-semibold pl-1">
                      {pastBookErrors.title}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <input
                    placeholder="Author"
                    value={pastBookForm.author}
                    onChange={(e) => {
                      setPastBookForm({
                        ...pastBookForm,
                        author: e.target.value,
                      });
                      if (pastBookErrors.author)
                        setPastBookErrors({ ...pastBookErrors, author: "" });
                    }}
                    className="p-4 border border-rule rounded-lg bg-paper font-semibold"
                  />
                  {pastBookErrors.author && (
                    <span className="text-xs text-rust font-semibold pl-1">
                      {pastBookErrors.author}
                    </span>
                  )}
                </div>
                <div className="md:col-span-2 flex flex-col gap-1">
                  <input
                    placeholder="Cover URL"
                    value={pastBookForm.cover}
                    onChange={(e) => {
                      setPastBookForm({
                        ...pastBookForm,
                        cover: e.target.value,
                      });
                      if (pastBookErrors.cover)
                        setPastBookErrors({ ...pastBookErrors, cover: "" });
                    }}
                    className="p-4 border border-rule rounded-lg bg-paper"
                  />
                  {pastBookErrors.cover && (
                    <span className="text-xs text-rust font-semibold pl-1">
                      {pastBookErrors.cover}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <input
                    placeholder="Month"
                    value={pastBookForm.dateRead}
                    onChange={(e) => {
                      setPastBookForm({
                        ...pastBookForm,
                        dateRead: e.target.value,
                      });
                      if (pastBookErrors.dateRead)
                        setPastBookErrors({
                          ...pastBookErrors,
                          dateRead: "",
                        });
                    }}
                    className="p-4 border border-rule rounded-lg bg-paper font-semibold"
                  />
                  {pastBookErrors.dateRead && (
                    <span className="text-xs text-rust font-semibold pl-1">
                      {pastBookErrors.dateRead}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <input
                    type="number"
                    step="0.1"
                    value={pastBookForm.rating}
                    onChange={(e) => {
                      setPastBookForm({
                        ...pastBookForm,
                        rating: parseFloat(e.target.value),
                      });
                      if (pastBookErrors.rating)
                        setPastBookErrors({ ...pastBookErrors, rating: "" });
                    }}
                    className="p-4 border border-rule rounded-lg bg-paper font-semibold"
                  />
                  {pastBookErrors.rating && (
                    <span className="text-xs text-rust font-semibold pl-1">
                      {pastBookErrors.rating}
                    </span>
                  )}
                </div>
                <div className="md:col-span-2 flex flex-col gap-1">
                  <textarea
                    placeholder="Summary"
                    value={pastBookForm.summary}
                    onChange={(e) => {
                      setPastBookForm({
                        ...pastBookForm,
                        summary: e.target.value,
                      });
                      if (pastBookErrors.summary)
                        setPastBookErrors({ ...pastBookErrors, summary: "" });
                    }}
                    className="p-4 border border-rule rounded-lg bg-paper h-32 resize-none"
                  />
                  {pastBookErrors.summary && (
                    <span className="text-xs text-rust font-semibold pl-1">
                      {pastBookErrors.summary}
                    </span>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={!!loadingAction}
                  className="md:col-span-2 bg-ink text-white font-semibold p-4 rounded-lg border border-rule disabled:opacity-50"
                >
                  {loadingAction === "manualArchive" ? (
                    <CircleNotch className="animate-spin" size={24} />
                  ) : (
                    "Add Past Book"
                  )}
                </button>
              </form>
            </section>
          </>
        }
        community={
          <>
            {/* Club Statistics */}
            <section className="min-w-0 rounded-lg border border-rule bg-[#fffdf7] p-5 sm:p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="shrink-0 p-2.5 bg-panel text-rust rounded-lg">
                  <TrendUp size={20} weight="fill" />
                </div>
                <h2 className="text-xl font-serif font-normal">Statistics</h2>
              </div>
              <form onSubmit={handleUpdateStats} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label
                      htmlFor="club-finished-7"
                      className="text-xs font-semibold text-ink/75"
                    >
                      Finished
                    </label>
                    <input
                      id="club-finished-7"
                      type="number"
                      value={finishedCount}
                      onChange={(e) =>
                        setFinishedCount(parseInt(e.target.value))
                      }
                      className="w-full p-3 border border-rule rounded-lg bg-paper font-semibold text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="club-active-8"
                      className="text-xs font-semibold text-ink/75"
                    >
                      Active
                    </label>
                    <input
                      id="club-active-8"
                      type="number"
                      value={membersCount}
                      onChange={(e) =>
                        setMembersCount(parseInt(e.target.value))
                      }
                      className="w-full p-3 border border-rule rounded-lg bg-paper font-semibold text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={!!loadingAction}
                  className="w-full bg-ink text-white font-semibold p-3 rounded-lg border border-rule text-xs disabled:opacity-50"
                >
                  {loadingAction === "stats" ? (
                    <CircleNotch className="animate-spin" size={20} />
                  ) : (
                    "Update Stats"
                  )}
                </button>
              </form>
            </section>
            {/* Community photo Section */}
            <section className="min-w-0 rounded-lg border border-rule bg-[#fffdf7] p-5 sm:p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="shrink-0 p-2.5 bg-panel text-rust rounded-lg">
                  <Camera size={20} weight="fill" />
                </div>
                <h2 className="text-xl font-serif font-normal">
                  Community Photo
                </h2>
              </div>
              <form onSubmit={handleUpdateCommunityImage} className="space-y-4">
                <div className="aspect-video w-full bg-paper rounded-lg border border-rule overflow-hidden mb-4">
                  <img
                    src={communityImageUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <input
                  aria-label="Community photo URL"
                  value={communityImageUrl}
                  onChange={(e) => setCommunityImageUrl(e.target.value)}
                  className="w-full p-3 border border-rule rounded-lg bg-paper font-medium text-xs"
                  placeholder="Paste Image URL here..."
                />
                <button
                  type="submit"
                  disabled={!!loadingAction}
                  className="w-full bg-ink text-white font-semibold p-3 rounded-lg border border-rule text-xs flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loadingAction === "community" ? (
                    <CircleNotch
                      className="animate-spin"
                      size={20}
                      weight="bold"
                    />
                  ) : (
                    "Update Vibe Photo"
                  )}
                </button>
              </form>
            </section>
          </>
        }
        requests={
          <>
            {/* Requests */}
            <section className="min-w-0 rounded-lg border border-rule bg-[#fffdf7] p-5 sm:p-8 shadow-sm">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="flex items-center gap-2 font-serif text-xl">
                    <Users weight="fill" /> Registrations
                  </h2>
                  <p className="mt-2 text-sm text-ink/80">
                    {submissions.length} saved requests ·{" "}
                    {distinctEmails(submissions)} distinct email addresses
                  </p>
                </div>
                <button
                  type="button"
                  disabled={exporting || !submissions.length}
                  onClick={handleDownloadExcel}
                  className="flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-paper transition-colors hover:bg-rust disabled:opacity-50"
                >
                  {exporting ? (
                    <CircleNotch className="motion-safe:animate-spin" />
                  ) : (
                    <Download weight="bold" />
                  )}
                  {exporting ? "Preparing workbook…" : "Export all to Excel"}
                </button>
              </div>
              <div className="space-y-4">
                <input
                  type="search"
                  placeholder="Search by name or email"
                  aria-label="Search requests"
                  className="w-full rounded-md border border-rule bg-white p-3 text-sm"
                  value={requestSearch}
                  onChange={(e) => setRequestSearch(e.target.value)}
                />
                {requestSearch.trim() && (
                  <p role="status" className="text-sm">
                    {matchingRequests.length} of {submissions.length} requests
                    shown
                  </p>
                )}
                {!matchingRequests.length && (
                  <p className="py-8 text-center text-sm">
                    {submissions.length
                      ? "No matching requests."
                      : "No membership requests yet."}
                  </p>
                )}
                {matchingRequests.map((sub) => (
                  <div
                    key={sub.id}
                    className="bg-white p-4 rounded-lg border border-rule relative"
                  >
                    <button
                      disabled={loadingAction === `delete-${sub.id}`}
                      onClick={() =>
                        setDeleteConfirmData({ id: sub.id, email: sub.email })
                      }
                      aria-label={"Delete request from " + sub.name}
                      className="absolute top-2 right-2 p-2 text-ink/70 hover:text-rust transition-colors"
                    >
                      {loadingAction === `delete-${sub.id}` ? (
                        <CircleNotch className="animate-spin" />
                      ) : (
                        <Trash weight="bold" size={18} />
                      )}
                    </button>
                    <h4 className="pr-10 font-semibold text-base flex items-center gap-2 flex-wrap wrap-anywhere">
                      <span>{sub.name}</span>
                      {sub.age && (
                        <span className="text-xs bg-ink/5 px-2 py-0.5 rounded-full font-semibold normal-case text-ink/60">
                          Age: {sub.age}
                        </span>
                      )}
                    </h4>
                    <div className="flex flex-col gap-1 mt-1">
                      <a
                        href={`https://wa.me/${sub.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`You received this message because you signified interest in joining *Is this a bookclub*. here is the link to join the official whatsapp group chat: https://chat.whatsapp.com/JIMVWDy51sd7YoBxPkDZJR Welcome, and we do hope you enjoy your stay. -ITABC TEAM`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-ink hover:underline"
                      >
                        <WhatsappLogo weight="fill" /> Invite to WhatsApp
                      </a>
                      <a
                        href={`mailto:${sub.email}?subject=${encodeURIComponent("Welcome to Is This A Bookclub?")}&body=${encodeURIComponent(`Hi ${sub.name},\n\nYou received this message because you signified interest in joining Is This A Bookclub.\n\nHere is the link to join the official WhatsApp group chat: https://chat.whatsapp.com/JIMVWDy51sd7YoBxPkDZJR\n\nWelcome, and we do hope you enjoy your stay.\n\n- ITABC TEAM`)}`}
                        className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-rust hover:underline"
                      >
                        <Envelope weight="fill" /> Invite by email
                      </a>
                      <div className="text-sm text-ink/75 wrap-anywhere">
                        {sub.email}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        }
        settings={
          <>
            {/* Theme Settings Control */}
            <section className="min-w-0 rounded-lg border border-rule bg-[#fffdf7] p-5 sm:p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="shrink-0 p-2.5 bg-panel text-rust rounded-lg">
                  <Sparkle size={20} weight="fill" />
                </div>
                <h2 className="text-xl font-serif font-normal">
                  Seasonal themes
                </h2>
              </div>
              <form onSubmit={handleUpdateFestive} className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="club-select-active-theme-9"
                    className="text-xs font-semibold text-ink/75"
                  >
                    Select Active Theme
                  </label>
                  <select
                    id="club-select-active-theme-9"
                    value={localActiveTheme}
                    onChange={(e) => {
                      const nextTheme = e.target.value;
                      setLocalActiveTheme(nextTheme);
                      setLocalFestiveGreeting(greetings[nextTheme] ?? "");
                    }}
                    className="w-full p-3 border border-rule rounded-lg bg-paper font-semibold text-sm focus:ring-4 focus:ring-ink/15 outline-none"
                  >
                    <option value="auto">Automatic (Lagos time)</option>
                    <option value="default">Default style all year</option>
                    <option value="christmas">Christmas Theme 🎄</option>
                    <option value="eid">Eid Theme 🌙</option>
                    <option value="valentine">
                      Valentine&apos;s Day Theme 💖
                    </option>
                    <option value="newyear">
                      New Year Celebration Theme 🎆
                    </option>
                  </select>
                </div>
                {localActiveTheme === "auto" ? (
                  <p className="text-sm">
                    Christmas runs Dec 1–30, New Year Dec 31–Jan 7 and
                    Valentine’s Feb 8–14. Eid dates follow the Umm al-Qura
                    calendar and may differ locally. Select a theme to override
                    the schedule.
                  </p>
                ) : (
                  localActiveTheme !== "default" && (
                    <div className="space-y-1">
                      <label
                        htmlFor="club-greeting-banner-text-optional--10"
                        className="text-xs font-semibold text-ink/75"
                      >
                        Greeting Banner Text (Optional)
                      </label>
                      <input
                        id="club-greeting-banner-text-optional--10"
                        value={localFestiveGreeting}
                        onChange={(e) =>
                          setLocalFestiveGreeting(e.target.value)
                        }
                        className="w-full p-3 border border-rule rounded-lg bg-paper font-semibold text-sm focus:ring-4 focus:ring-ink/15 outline-none"
                        placeholder="Custom greeting banner message..."
                      />
                    </div>
                  )
                )}
                <button
                  type="submit"
                  disabled={!!loadingAction}
                  className="w-full bg-rust text-white font-semibold p-3 rounded-lg border border-rule text-xs disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loadingAction === "festive" ? (
                    <CircleNotch className="animate-spin" size={20} />
                  ) : (
                    "Save Theme Settings"
                  )}
                </button>
              </form>
            </section>
          </>
        }
      />
      <AnimatePresence>
        {isArchiveModalOpen && archiveForm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-ink/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-xl bg-paper rounded-lg border border-rule max-h-[85vh] flex flex-col overflow-hidden"
            >
              {/* Fixed Header */}
              <div className="p-6 md:p-8 pb-4 border-b-2 border-dashed border-rule shrink-0">
                <h3 className="text-2xl font-serif font-normal text-ink mb-2">
                  Archive Current Read
                </h3>
                <p className="text-xs font-semibold text-ink/75">
                  Review and edit details before archiving
                </p>
              </div>

              {/* Scrollable Form Body */}
              <div className="flex-1 overflow-y-auto p-6 md:p-8 pt-4 pb-4 custom-scrollbar">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="club-title-11"
                      className="text-xs font-semibold text-ink/75"
                    >
                      Title
                    </label>
                    <input
                      id="club-title-11"
                      value={archiveForm.title}
                      onChange={(e) =>
                        setArchiveForm({
                          ...archiveForm,
                          title: e.target.value,
                        })
                      }
                      className="p-3 border border-rule rounded-lg bg-white font-semibold text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="club-author-12"
                      className="text-xs font-semibold text-ink/75"
                    >
                      Author
                    </label>
                    <input
                      id="club-author-12"
                      value={archiveForm.author}
                      onChange={(e) =>
                        setArchiveForm({
                          ...archiveForm,
                          author: e.target.value,
                        })
                      }
                      className="p-3 border border-rule rounded-lg bg-white font-semibold text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-2 sm:col-span-2">
                    <label
                      htmlFor="club-cover-url-13"
                      className="text-xs font-semibold text-ink/75"
                    >
                      Cover URL
                    </label>
                    <input
                      id="club-cover-url-13"
                      value={archiveForm.cover}
                      onChange={(e) =>
                        setArchiveForm({
                          ...archiveForm,
                          cover: e.target.value,
                        })
                      }
                      className="p-3 border border-rule rounded-lg bg-white text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="club-month-date-read--14"
                      className="text-xs font-semibold text-ink/75"
                    >
                      Month (Date Read)
                    </label>
                    <input
                      id="club-month-date-read--14"
                      value={archiveForm.dateRead}
                      onChange={(e) =>
                        setArchiveForm({
                          ...archiveForm,
                          dateRead: e.target.value,
                        })
                      }
                      className="p-3 border border-rule rounded-lg bg-white font-semibold text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="club-rating-15"
                      className="text-xs font-semibold text-ink/75"
                    >
                      Rating
                    </label>
                    <input
                      id="club-rating-15"
                      type="number"
                      step="0.1"
                      value={archiveForm.rating}
                      onChange={(e) =>
                        setArchiveForm({
                          ...archiveForm,
                          rating: parseFloat(e.target.value),
                        })
                      }
                      className="p-3 border border-rule rounded-lg bg-white font-semibold text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-2 sm:col-span-2">
                    <label
                      htmlFor="club-summary-16"
                      className="text-xs font-semibold text-ink/75"
                    >
                      Summary
                    </label>
                    <textarea
                      id="club-summary-16"
                      value={archiveForm.summary}
                      onChange={(e) =>
                        setArchiveForm({
                          ...archiveForm,
                          summary: e.target.value,
                        })
                      }
                      className="p-3 border border-rule rounded-lg bg-white h-24 text-sm resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* Fixed Footer */}
              <div className="p-6 md:p-8 pt-4 border-t-2 border-dashed border-rule shrink-0">
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsArchiveModalOpen(false);
                      setArchiveForm(null);
                    }}
                    className="py-3 bg-white text-ink font-semibold rounded-lg border border-rule hover:bg-paper transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmArchive}
                    disabled={loadingAction === "archiving"}
                    className="py-3 bg-ink text-white font-semibold rounded-lg border border-rule transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loadingAction === "archiving" ? (
                      <CircleNotch className="animate-spin" size={20} />
                    ) : (
                      "Archive"
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {deleteConfirmData && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-ink/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-paper p-8 rounded-lg border border-rule text-center"
            >
              <div className="w-16 h-16 bg-rust/10 text-rust rounded-lg border border-rust flex items-center justify-center mx-auto mb-6">
                <Trash size={32} weight="fill" />
              </div>
              <h3 className="text-xl font-serif font-normal text-ink mb-2">
                Confirm Deletion
              </h3>
              <p className="text-sm font-medium text-ink/60 mb-8 leading-relaxed">
                Are you sure you want to remove{" "}
                <span className="font-semibold text-ink">
                  {deleteConfirmData.email}
                </span>{" "}
                from the join requests?
              </p>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => setDeleteConfirmData(null)}
                  className="py-3 bg-white text-ink font-semibold rounded-lg border border-rule hover:bg-paper transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() =>
                    handleDeleteRequest(
                      deleteConfirmData.id,
                      deleteConfirmData.email,
                    )
                  }
                  disabled={!!loadingAction}
                  className="py-3 bg-rust text-white font-semibold rounded-lg border border-rule transition-all disabled:opacity-50"
                >
                  {loadingAction?.startsWith("delete-") ? (
                    <CircleNotch className="animate-spin mx-auto" size={20} />
                  ) : (
                    "Delete"
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface ReorderableBookItemProps {
  book: Book;
  editingBookId: string | null;
  editBookForm: Book | null;
  loadingAction: string | null;
  onStartEdit: (book: Book) => void;
  onCancelEdit: () => void;
  onUpdatePastBook: (e: React.FormEvent) => void;
  onDeletePastBook: (id: string) => void;
  setEditBookForm: (form: Book) => void;
  onDragEnd: () => void;
}

function ReorderableBookItem({
  book,
  editingBookId,
  editBookForm,
  loadingAction,
  onStartEdit,
  onCancelEdit,
  onUpdatePastBook,
  onDeletePastBook,
  setEditBookForm,
  onDragEnd,
}: ReorderableBookItemProps) {
  const controls = useDragControls();
  const isEditing = editingBookId === book.id;

  return (
    <Reorder.Item
      value={book}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDragEnd}
      className="group relative bg-paper p-4 md:p-6 rounded-lg border border-rule transition-all select-none"
      style={{ position: "relative" }}
    >
      {isEditing && editBookForm ? (
        <form onSubmit={onUpdatePastBook} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              placeholder="Title"
              value={editBookForm.title}
              onChange={(e) =>
                setEditBookForm({ ...editBookForm, title: e.target.value })
              }
              className="p-3 border border-rule rounded-lg bg-white font-semibold text-sm"
            />
            <input
              placeholder="Author"
              value={editBookForm.author}
              onChange={(e) =>
                setEditBookForm({ ...editBookForm, author: e.target.value })
              }
              className="p-3 border border-rule rounded-lg bg-white font-semibold text-sm"
            />
            <input
              placeholder="Cover URL"
              value={editBookForm.cover}
              onChange={(e) =>
                setEditBookForm({ ...editBookForm, cover: e.target.value })
              }
              className="md:col-span-2 p-3 border border-rule rounded-lg bg-white text-xs"
            />
            <input
              placeholder="Month"
              value={editBookForm.dateRead}
              onChange={(e) =>
                setEditBookForm({ ...editBookForm, dateRead: e.target.value })
              }
              className="p-3 border border-rule rounded-lg bg-white font-semibold text-sm"
            />
            <input
              type="number"
              step="0.1"
              value={editBookForm.rating}
              onChange={(e) =>
                setEditBookForm({
                  ...editBookForm,
                  rating: parseFloat(e.target.value),
                })
              }
              className="p-3 border border-rule rounded-lg bg-white font-semibold text-sm"
            />
            <textarea
              placeholder="Summary"
              value={editBookForm.summary}
              onChange={(e) =>
                setEditBookForm({ ...editBookForm, summary: e.target.value })
              }
              className="md:col-span-2 p-3 border border-rule rounded-lg bg-white h-24 text-sm resize-none"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              disabled={loadingAction === `update-past-${book.id}`}
              className="flex-1 bg-ink text-white font-semibold p-3 rounded-lg border border-rule text-xs flex items-center justify-center gap-2"
            >
              {loadingAction === `update-past-${book.id}` ? (
                <CircleNotch className="animate-spin" />
              ) : (
                <FloppyDisk weight="bold" />
              )}{" "}
              Save Changes
            </button>
            <button
              type="button"
              onClick={onCancelEdit}
              className="flex-1 bg-white text-ink font-semibold p-3 rounded-lg border border-rule text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="flex gap-2 sm:gap-4 items-start sm:items-center">
          {/* Drag Handle */}
          <div
            onPointerDown={(e) => controls.start(e)}
            className="cursor-grab active:cursor-grabbing p-2 hover:bg-ink/5 rounded-lg border border-transparent hover:border-rule transition-all text-ink/75 hover:text-ink shrink-0 mt-1 sm:mt-0"
            style={{ touchAction: "none" }}
            title="Drag to reorder"
          >
            <DotsSix size={24} weight="bold" />
          </div>

          <div className="flex-1 min-w-0 flex flex-col sm:flex-row gap-4 md:gap-6 items-start">
            <div className="w-20 sm:w-16 h-28 sm:h-24 shrink-0 bg-white rounded-lg border border-rule overflow-hidden self-start">
              <img
                src={book.cover}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0 w-full">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                <div className="min-w-0">
                  <h3 className="font-serif font-normal text-lg text-ink break-words whitespace-normal">
                    {book.title}
                  </h3>
                  <p className="text-xs font-semibold text-ink/75">
                    {book.author}
                  </p>
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                  <button
                    aria-label={"Edit " + book.title}
                    onClick={() => onStartEdit(book)}
                    className="flex-1 sm:flex-none p-2 bg-white text-ink rounded-lg border border-rule transition-all flex items-center justify-center"
                  >
                    <PencilLine size={18} weight="bold" />
                  </button>
                  <button
                    aria-label={"Delete " + book.title}
                    onClick={() => onDeletePastBook(book.id)}
                    disabled={loadingAction === `delete-past-${book.id}`}
                    className="flex-1 sm:flex-none p-2 bg-rust text-white rounded-lg border border-rule transition-all disabled:opacity-50 flex items-center justify-center"
                  >
                    {loadingAction === `delete-past-${book.id}` ? (
                      <CircleNotch className="animate-spin" size={18} />
                    ) : (
                      <Trash size={18} weight="bold" />
                    )}
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 md:gap-4">
                <span className="inline-flex items-center gap-1 text-xs md:text-xs font-semibold text-rust bg-ink/10 px-2 py-0.5 rounded-full border border-rule">
                  <Calendar size={12} weight="bold" /> {book.dateRead}
                </span>
                <span className="text-xs md:text-xs font-semibold text-rust bg-rust/10 px-2 py-0.5 rounded-full border border-rust/20">
                  ★{" "}
                  {book.rating !== undefined && !isNaN(book.rating)
                    ? book.rating
                    : "N/A"}
                </span>
              </div>
              <p className="mt-3 text-xs text-ink/60 line-clamp-2 md:line-clamp-3 italic font-medium leading-relaxed">
                {book.summary}
              </p>
            </div>
          </div>
        </div>
      )}
    </Reorder.Item>
  );
}

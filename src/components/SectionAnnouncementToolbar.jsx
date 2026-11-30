// src/components/SectionAnnouncementToolbar.jsx
import { useState } from "react";
import { sendSectionAnnouncement } from "../services/api";

export default function SectionAnnouncementToolbar({
  course,
  enrolledCount = 0,
  onAnnouncementSent,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  if (!course) return null;

  const openModal = () => {
    setSubject("");
    setMessage("");
    setError("");
    setIsOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!subject.trim() || !message.trim()) {
      setError("Please enter both a subject and a message.");
      return;
    }

    setIsSending(true);
    try {
      const res = await sendSectionAnnouncement(course.id, {
        subject: subject.trim(),
        message: message.trim(),
      });
      setIsOpen(false);
      if (typeof onAnnouncementSent === "function") {
        onAnnouncementSent(
          res?.message ||
            `Announcement broadcast to ${enrolledCount} enrolled student(s).`
        );
      }
    } catch (err) {
      setError(err.message || "Failed to send class announcement.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        disabled={enrolledCount === 0}
        title={
          enrolledCount === 0
            ? "No enrolled students in this section yet"
            : `Notify ${enrolledCount} enrolled student(s)`
        }
        className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-semibold transition flex items-center gap-1.5"
      >
        <i className="fa-solid fa-bullhorn"></i>
        <span>Announce to Class</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 flex items-center justify-center text-sm">
                  <i className="fa-solid fa-bullhorn"></i>
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Class Announcement — {course.courseCode}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Delivers immediately to {enrolledCount} actively enrolled{" "}
                    {enrolledCount === 1 ? "student" : "students"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  {error}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="announcementSubject"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Subject <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {subject.length}/120
                  </span>
                </div>
                <input
                  id="announcementSubject"
                  type="text"
                  maxLength={120}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Midterm Exam Room Change or Lab Deadline"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="announcementMessage"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Message <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {message.length}/1000
                  </span>
                </div>
                <textarea
                  id="announcementMessage"
                  rows={4}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your announcement for students enrolled in this section..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSending || !subject.trim() || !message.trim()}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <i className="fa-solid fa-paper-plane"></i>
                  <span>{isSending ? "Sending..." : "Broadcast Notice"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
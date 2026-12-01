// src/components/ExamScheduleModal.jsx
import { useState, useEffect } from "react";
import { updateCourseExamSchedule } from "../services/api";

export default function ExamScheduleModal({
  isOpen,
  onClose,
  course,
  onUpdated = null,
}) {
  const [examDate, setExamDate] = useState("");
  const [examStartTime, setExamStartTime] = useState("");
  const [examEndTime, setExamEndTime] = useState("");
  const [examRoom, setExamRoom] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && course) {
      setExamDate(course.examDate || "");
      setExamStartTime(course.examStartTime ? course.examStartTime.slice(0, 5) : "");
      setExamEndTime(course.examEndTime ? course.examEndTime.slice(0, 5) : "");
      setExamRoom(course.examRoom || "");
      setError("");
    }
  }, [isOpen, course]);

  if (!isOpen || !course) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!examDate || !examStartTime || !examEndTime) {
      setError("Exam date, start time, and end time are all required.");
      return;
    }

    if (examStartTime >= examEndTime) {
      setError(
        `Exam end time (${examEndTime}) must be after start time (${examStartTime}). Check AM/PM settings.`
      );
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateCourseExamSchedule(course.id, {
        examDate,
        examStartTime,
        examEndTime,
        examRoom: examRoom.trim() || null,
      });
      if (typeof onUpdated === "function") {
        onUpdated(updated, false);
      }
      onClose();
    } catch (err) {
      setError(err.message || "Failed to update final exam schedule.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClear = async () => {
    setError("");
    setIsSaving(true);
    try {
      const updated = await updateCourseExamSchedule(course.id, {
        examDate: null,
        examStartTime: null,
        examEndTime: null,
        examRoom: null,
      });
      if (typeof onUpdated === "function") {
        onUpdated(updated, true);
      }
      onClose();
    } catch (err) {
      setError(err.message || "Failed to clear final exam schedule.");
    } finally {
      setIsSaving(false);
    }
  };

  const hasExistingExam = Boolean(course.examDate && course.examStartTime && course.examEndTime);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
              Final Examination Scheduling
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              {course.courseCode} — {course.title}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {course.enrolledCount ?? 0} enrolled student(s)
              {course.termCode ? ` • ${course.termCode}` : ""}
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-sm font-bold"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Exam Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="time"
                value={examStartTime}
                onChange={(e) => setExamStartTime(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                End Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="time"
                value={examEndTime}
                onChange={(e) => setExamEndTime(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Exam Hall / Room
            </label>
            <input
              type="text"
              maxLength={80}
              value={examRoom}
              onChange={(e) => setExamRoom(e.target.value)}
              placeholder="e.g. Nelson Mandela Exam Hall A"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            {hasExistingExam ? (
              <button
                type="button"
                disabled={isSaving}
                onClick={handleClear}
                className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition"
              >
                Clear Slot
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                disabled={isSaving}
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-2xs"
              >
                {isSaving ? "Saving..." : "Save Exam Slot"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
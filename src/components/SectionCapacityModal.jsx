// src/components/SectionCapacityModal.jsx
import { useState, useEffect } from "react";
import { updateCourseSection } from "../services/api";

const DAYS_OF_WEEK = ["MON", "TUE", "WED", "THU", "FRI"];

export default function SectionCapacityModal({
  isOpen,
  onClose,
  course,
  onUpdated = null,
}) {
  const [maxCapacity, setMaxCapacity] = useState("30");
  const [selectedDays, setSelectedDays] = useState([]);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [room, setRoom] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && course) {
      setMaxCapacity(String(course.maxCapacity ?? 30));
      setSelectedDays(
        course.meetingDays
          ? course.meetingDays
              .split(",")
              .map((d) => d.trim().toUpperCase())
              .filter(Boolean)
          : []
      );
      setStartTime(course.startTime ? course.startTime.slice(0, 5) : "");
      setEndTime(course.endTime ? course.endTime.slice(0, 5) : "");
      setRoom(course.room || "");
      setError("");
    }
  }, [isOpen, course]);

  if (!isOpen || !course) return null;

  const toggleDay = (day) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const currentCapacity = course.maxCapacity ?? 30;
  const enrolledCount = course.enrolledCount ?? 0;
  const waitlistCount = course.waitlistCount ?? 0;
  const parsedNewCapacity = Number(maxCapacity) || 0;

  const estimatedNewHeadroom = Math.max(0, parsedNewCapacity - enrolledCount);
  const estimatedAutoPromotions = Math.min(waitlistCount, estimatedNewHeadroom);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!parsedNewCapacity || parsedNewCapacity < 1 || parsedNewCapacity > 500) {
      setError("Seat capacity must be between 1 and 500.");
      return;
    }

    if ((startTime && !endTime) || (!startTime && endTime)) {
      setError("Provide both a start time and an end time, or leave both blank.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await updateCourseSection(course.id, {
        maxCapacity: parsedNewCapacity,
        meetingDays: selectedDays.length > 0 ? selectedDays.join(",") : null,
        startTime: startTime || null,
        endTime: endTime || null,
        room: room.trim() || null,
      });

      if (typeof onUpdated === "function") {
        onUpdated(response);
      }
      onClose();
    } catch (err) {
      setError(err.message || "Failed to update section capacity and schedule.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              Section Capacity &amp; Schedule Control
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              {course.courseCode} — {course.title}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Currently {enrolledCount} / {currentCapacity} enrolled
              {waitlistCount > 0 ? ` • ${waitlistCount} student(s) on waitlist` : ""}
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
          {/* Seat Capacity */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Section Seat Capacity <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min={Math.max(1, enrolledCount)}
              max={500}
              value={maxCapacity}
              onChange={(e) => setMaxCapacity(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Minimum allowed based on active enrollment: {Math.max(1, enrolledCount)} seat(s).
            </p>
          </div>

          {/* Live FIFO Waitlist Promotion Preview */}
          {waitlistCount > 0 && (
            <div
              className={`p-3 rounded-xl border text-xs ${
                estimatedAutoPromotions > 0
                  ? "bg-purple-50 border-purple-200 text-purple-900"
                  : "bg-slate-50 border-slate-200 text-slate-600"
              }`}
            >
              <div className="font-bold flex items-center gap-1.5">
                <i className="fa-solid fa-users-line"></i>
                <span>FIFO Waitlist Auto-Promotion Preview</span>
              </div>
              <p className="mt-1 text-[11px]">
                {estimatedAutoPromotions > 0
                  ? `Expanding capacity to ${parsedNewCapacity} will automatically promote up to ${estimatedAutoPromotions} waitlisted student(s) in queue order to Pending Advisor Approval.`
                  : "Increase seat capacity above active commitments to auto-promote waitlisted students."}
              </p>
            </div>
          )}

          {/* Meeting Days */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Meeting Days
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DAYS_OF_WEEK.map((day) => {
                const active = selectedDays.includes(day);
                return (
                  <button
                    type="button"
                    key={day}
                    onClick={() => toggleDay(day)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                      active
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Start / End Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                End Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Room */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Room / Location
            </label>
            <input
              type="text"
              maxLength={100}
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g. Main Auditorium 101"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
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
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-2xs"
            >
              {isSaving ? "Saving Section..." : "Save Section Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
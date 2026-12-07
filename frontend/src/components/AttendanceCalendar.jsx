import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { attendanceService } from '../services/api';
import StatusBadge from './StatusBadge';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function AttendanceCalendar() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [calendarData, setCalendarData] = useState({});
  const [selectedDate, setSelectedDate] = useState(now.toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    attendanceService
      .getCalendar(month, year)
      .then((res) => {
        if (active) {
          setCalendarData(res.data.data?.days || {});
        }
      })
      .catch(() => {
        if (active) setCalendarData({});
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [month, year]);

  const handlePrevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const firstDayIndex = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayIndex; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const selectedDayInfo = calendarData[selectedDate] || null;

  return (
    <div className="bg-white border border-sand rounded-lg p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-sand/70">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-md bg-ivory border border-sand text-forest flex items-center justify-center">
            <CalendarIcon className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-charcoal">
              Attendance Calendar
            </h3>
            <p className="text-xs text-muted">Select any date to inspect subject-wise records</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-1.5 rounded-md border border-sand bg-ivory hover:bg-sand-light text-charcoal transition-colors"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-display text-sm font-semibold text-charcoal min-w-[130px] text-center">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-1.5 rounded-md border border-sand bg-ivory hover:bg-sand-light text-charcoal transition-colors"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-5">
        {/* Calendar Grid */}
        <div className="lg:col-span-2">
          <div className="grid grid-cols-7 gap-1.5 mb-2">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted py-1"
              >
                {day}
              </div>
            ))}
          </div>

          {loading ? (
            <div className="py-16 text-center text-xs text-muted">Loading calendar...</div>
          ) : (
            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((day, idx) => {
                if (!day) return <div key={`empty-${idx}`} className="h-11" />;

                const paddedMonth = String(month).padStart(2, '0');
                const paddedDay = String(day).padStart(2, '0');
                const dateKey = `${year}-${paddedMonth}-${paddedDay}`;
                const info = calendarData[dateKey];
                const isSelected = selectedDate === dateKey;

                let indicatorClass = 'bg-sand'; // holiday / no classes
                if (info?.dayStatus === 'present') indicatorClass = 'bg-forest';
                else if (info?.dayStatus === 'absent') indicatorClass = 'bg-terracotta';
                else if (info?.dayStatus === 'mixed') indicatorClass = 'bg-sage';

                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => setSelectedDate(dateKey)}
                    className={`h-11 rounded-md border flex flex-col items-center justify-center gap-1 transition-colors ${
                      isSelected
                        ? 'border-forest bg-sage-soft'
                        : 'border-sand/70 hover:bg-ivory bg-white'
                    }`}
                  >
                    <span
                      className={`text-xs font-medium ${
                        isSelected ? 'text-forest font-semibold' : 'text-charcoal'
                      }`}
                    >
                      {day}
                    </span>
                    <span className={`w-1.5 h-1.5 rounded-full ${indicatorClass}`} />
                  </button>
                );
              })}
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 mt-4 pt-3 border-t border-sand/70 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-forest" /> All Present
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-terracotta" /> Absent
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sage" /> Mixed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sand" /> No Classes / Holiday
            </span>
          </div>
        </div>

        {/* Selected Date Details */}
        <div className="bg-ivory/70 border border-sand rounded-lg p-4 flex flex-col">
          <div className="pb-3 border-b border-sand">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Selected Date
            </div>
            <div className="font-display text-sm font-semibold text-charcoal mt-0.5">
              {new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </div>
          </div>

          <div className="flex-1 pt-3 space-y-2.5 overflow-y-auto max-h-72">
            {!selectedDayInfo ? (
              <div className="py-10 text-center text-xs text-muted">
                No classes were conducted on this date.
              </div>
            ) : (
              selectedDayInfo.records.map((rec) => (
                <div
                  key={rec._id}
                  className="bg-white border border-sand rounded-md p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-semibold text-charcoal">
                      {rec.subject?.code} — {rec.subject?.name}
                    </div>
                    <div className="text-[11px] text-muted mt-0.5">{rec.sessionLabel}</div>
                  </div>
                  <StatusBadge status={rec.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

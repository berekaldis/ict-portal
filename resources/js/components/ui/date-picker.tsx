import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import React, { useMemo, useState } from 'react';

interface DatePickerProps {
    value: string; // MM/DD/YYYY
    onChange: (formatted: string, date: Date) => void;
    placeholder?: string;
    className?: string;
}

const MONTHS = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

function parseDateValue(val: string): Date | null {
    const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(val.trim());
    if (!match) return null;
    const month = parseInt(match[1], 10) - 1;
    const day = parseInt(match[2], 10);
    const year = parseInt(match[3], 10);
    const d = new Date(year, month, day);
    if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) {
        return null;
    }
    return d;
}

export function formatMMDDYYYY(date: Date): string {
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${mm}/${dd}/${yyyy}`;
}

export function DatePicker({
    value,
    onChange,
    placeholder = 'MM/DD/YYYY',
    className,
}: DatePickerProps) {
    const selectedDate = useMemo(() => parseDateValue(value), [value]);
    const today = useMemo(() => new Date(), []);

    const [open, setOpen] = useState(false);
    const [viewYear, setViewYear] = useState<number>(
        () => selectedDate?.getFullYear() ?? today.getFullYear(),
    );
    const [viewMonth, setViewMonth] = useState<number>(
        () => selectedDate?.getMonth() ?? today.getMonth(),
    );

    const years = useMemo(() => {
        const list: number[] = [];
        const base = today.getFullYear();
        for (let y = base - 15; y <= base + 10; y++) {
            list.push(y);
        }
        return list;
    }, [today]);

    const calendarDays = useMemo(() => {
        const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

        const cells: { date: Date; inMonth: boolean }[] = [];

        for (let i = firstDayOfMonth - 1; i >= 0; i--) {
            cells.push({
                date: new Date(viewYear, viewMonth - 1, daysInPrevMonth - i),
                inMonth: false,
            });
        }

        for (let d = 1; d <= daysInMonth; d++) {
            cells.push({
                date: new Date(viewYear, viewMonth, d),
                inMonth: true,
            });
        }

        while (cells.length < 42) {
            const nextDay = cells.length - (firstDayOfMonth + daysInMonth) + 1;
            cells.push({
                date: new Date(viewYear, viewMonth + 1, nextDay),
                inMonth: false,
            });
        }

        return cells;
    }, [viewYear, viewMonth]);

    const goPrevMonth = () => {
        if (viewMonth === 0) {
            setViewMonth(11);
            setViewYear((y) => y - 1);
        } else {
            setViewMonth((m) => m - 1);
        }
    };

    const goNextMonth = () => {
        if (viewMonth === 11) {
            setViewMonth(0);
            setViewYear((y) => y + 1);
        } else {
            setViewMonth((m) => m + 1);
        }
    };

    const handleSelect = (date: Date) => {
        onChange(formatMMDDYYYY(date), date);
        setViewYear(date.getFullYear());
        setViewMonth(date.getMonth());
        setOpen(false);
    };

    return (
        <Popover
            open={open}
            onOpenChange={(nextOpen) => {
                setOpen(nextOpen);
                if (nextOpen && selectedDate) {
                    setViewYear(selectedDate.getFullYear());
                    setViewMonth(selectedDate.getMonth());
                }
            }}
        >
            <PopoverTrigger asChild>
                <button
                    type="button"
                    className={cn(
                        'flex w-full items-center gap-2 rounded border border-border bg-background px-2.5 py-1.5 text-left text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary',
                        !value && 'text-muted-foreground',
                        className,
                    )}
                >
                    <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="truncate tabular-nums">{value || placeholder}</span>
                </button>
            </PopoverTrigger>

            <PopoverContent align="start" className="w-[290px] p-3">
                {/* Header: < [Month] [Year] > */}
                <div className="mb-3 flex items-center justify-between gap-1.5">
                    <button
                        type="button"
                        onClick={goPrevMonth}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-muted/60 text-foreground hover:bg-muted"
                        aria-label="Previous month"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>

                    <div className="flex items-center gap-1.5">
                        <select
                            value={viewMonth}
                            onChange={(e) => setViewMonth(Number(e.target.value))}
                            className="h-7 rounded border border-border bg-background px-2 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                        >
                            {MONTHS.map((m, idx) => (
                                <option key={m} value={idx}>
                                    {m}
                                </option>
                            ))}
                        </select>

                        <select
                            value={viewYear}
                            onChange={(e) => setViewYear(Number(e.target.value))}
                            className="h-7 rounded border border-border bg-background px-2 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                        >
                            {years.map((y) => (
                                <option key={y} value={y}>
                                    {y}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="button"
                        onClick={goNextMonth}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-muted/60 text-foreground hover:bg-muted"
                        aria-label="Next month"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </div>

                {/* Weekday Headers */}
                <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold text-muted-foreground">
                    {WEEKDAYS.map((day) => (
                        <div key={day} className="py-1">
                            {day}
                        </div>
                    ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
                    {calendarDays.map(({ date, inMonth }, idx) => {
                        const isSelected =
                            selectedDate &&
                            date.getFullYear() === selectedDate.getFullYear() &&
                            date.getMonth() === selectedDate.getMonth() &&
                            date.getDate() === selectedDate.getDate();

                        return (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => handleSelect(date)}
                                className={cn(
                                    'mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs transition-colors',
                                    inMonth ? 'text-foreground hover:bg-muted' : 'text-muted-foreground/40 hover:bg-muted/50',
                                    isSelected && 'bg-blue-600 font-semibold text-white hover:bg-blue-700',
                                )}
                            >
                                {date.getDate()}
                            </button>
                        );
                    })}
                </div>
            </PopoverContent>
        </Popover>
    );
}

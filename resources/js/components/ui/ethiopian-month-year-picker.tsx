import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Calendar as CalendarIcon, Check, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import React, { useMemo, useState } from 'react';

export const ETHIOPIAN_MONTHS = [
    { index: 0, am: 'መስከረም', en: 'Meskerem' },
    { index: 1, am: 'ጥቅምት', en: 'Tikimt' },
    { index: 2, am: 'ኅዳር', en: 'Hidar' },
    { index: 3, am: 'ታኅሣሥ', en: 'Tahsas' },
    { index: 4, am: 'ጥር', en: 'Tir' },
    { index: 5, am: 'የካቲት', en: 'Yekatit' },
    { index: 6, am: 'መጋቢት', en: 'Megabit' },
    { index: 7, am: 'ሚያዝያ', en: 'Miazia' },
    { index: 8, am: 'ግንቦት', en: 'Ginbot' },
    { index: 9, am: 'ሰኔ', en: 'Sene' },
    { index: 10, am: 'ሐምሌ', en: 'Hamle' },
    { index: 11, am: 'ነሐሴ', en: 'Nehase' },
    { index: 12, am: 'ጳጉሜን', en: 'Pagume' },
];

interface EthiopianMonthYearPickerProps {
    month: string;
    year: string;
    onChange: (month: string, year: string) => void;
    placeholder?: string;
    className?: string;
}

export function EthiopianMonthYearPicker({
    month,
    year,
    onChange,
    placeholder = 'ወር ይምረጡ...',
    className,
}: EthiopianMonthYearPickerProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');

    const years = useMemo(() => {
        const list: number[] = [];
        for (let y = 2010; y <= 2025; y++) {
            list.push(y);
        }
        return list;
    }, []);

    const currentMonthIndex = useMemo(() => {
        const found = ETHIOPIAN_MONTHS.find(
            (m) => m.am === month || m.en.toLowerCase() === month.toLowerCase(),
        );
        return found ? found.index : 4; // default ጥር
    }, [month]);

    const currentYear = parseInt(year, 10) || 2018;

    const filteredMonths = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return ETHIOPIAN_MONTHS;
        return ETHIOPIAN_MONTHS.filter(
            (m) => m.am.includes(search.trim()) || m.en.toLowerCase().includes(q),
        );
    }, [search]);

    const handlePrev = () => {
        if (currentMonthIndex === 0) {
            onChange(ETHIOPIAN_MONTHS[12].am, String(currentYear - 1));
        } else {
            onChange(ETHIOPIAN_MONTHS[currentMonthIndex - 1].am, String(currentYear));
        }
    };

    const handleNext = () => {
        if (currentMonthIndex === 12) {
            onChange(ETHIOPIAN_MONTHS[0].am, String(currentYear + 1));
        } else {
            onChange(ETHIOPIAN_MONTHS[currentMonthIndex + 1].am, String(currentYear));
        }
    };

    const handleMonthSelect = (amMonth: string) => {
        onChange(amMonth, String(currentYear));
        setOpen(false);
        setSearch('');
    };

    const handleYearChange = (newYear: string) => {
        const selectedAm = ETHIOPIAN_MONTHS[currentMonthIndex]?.am ?? month;
        onChange(selectedAm, newYear);
    };

    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (!next) setSearch('');
            }}
        >
            <PopoverTrigger asChild>
                <button
                    type="button"
                    className={cn(
                        'flex w-full items-center gap-2 rounded border border-border bg-background px-2.5 py-1.5 text-left text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary',
                        !month && 'text-muted-foreground',
                        className,
                    )}
                >
                    <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">{month || placeholder}</span>
                </button>
            </PopoverTrigger>

            <PopoverContent align="start" className="w-[290px] p-3">
                {/* Header: < [Month] [Ethiopian Year] > */}
                <div className="mb-2.5 flex items-center justify-between gap-1.5">
                    <button
                        type="button"
                        onClick={handlePrev}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted/60 text-foreground hover:bg-muted"
                        aria-label="Previous month"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>

                    <div className="flex flex-1 items-center justify-center gap-1.5">
                        <span className="rounded border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground">
                            {ETHIOPIAN_MONTHS[currentMonthIndex]?.am ?? month}
                        </span>

                        <select
                            value={String(currentYear)}
                            onChange={(e) => handleYearChange(e.target.value)}
                            className="h-7 rounded border border-border bg-background px-2 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                        >
                            {years.map((y) => (
                                <option key={y} value={String(y)}>
                                    {y}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="button"
                        onClick={handleNext}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted/60 text-foreground hover:bg-muted"
                        aria-label="Next month"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </div>

                {/* Searchable Month List */}
                <div className="relative mb-2">
                    <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search month (መስከረም, ጥቅምት...)"
                        className="h-8 pl-8 text-xs"
                    />
                </div>

                <div className="max-h-52 space-y-0.5 overflow-y-auto pr-1">
                    {filteredMonths.length === 0 ? (
                        <p className="py-3 text-center text-xs text-muted-foreground">
                            No month found.
                        </p>
                    ) : (
                        filteredMonths.map((m) => {
                            const isSelected = m.index === currentMonthIndex;
                            return (
                                <button
                                    key={m.am}
                                    type="button"
                                    onClick={() => handleMonthSelect(m.am)}
                                    className={cn(
                                        'flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs transition-colors',
                                        isSelected
                                            ? 'bg-blue-600 font-semibold text-white'
                                            : 'text-foreground hover:bg-muted',
                                    )}
                                >
                                    <span>
                                        {m.am} <span className={cn('ml-1 text-[11px]', isSelected ? 'text-blue-100' : 'text-muted-foreground')}>({m.en})</span>
                                    </span>
                                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                                </button>
                            );
                        })
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}

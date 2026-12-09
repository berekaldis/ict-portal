import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { Calculator } from 'lucide-react';
import React, { useMemo, useState } from 'react';

const COMPANIES = [
    { label: 'Trattoria — 10% Service Charge', value: '10' },
    { label: "Kaldi's Coffee — 4.35% Service Charge", value: '4.35' },
] as const;

const VAT_PERCENT = 15;

function formatETB(amount: number): string {
    return (
        amount.toLocaleString('en-ET', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }) + ' ETB'
    );
}

export default function PriceCalculator() {
    const [companyRate, setCompanyRate] = useState<string>('10');
    const [finalPriceInput, setFinalPriceInput] = useState<string>('1550');
    const [manualTrigger, setManualTrigger] = useState<number>(0);

    const calculation = useMemo(() => {
        const trimmed = finalPriceInput.trim();
        const finalPrice = Number(finalPriceInput);
        const servicePercent = Number(companyRate);

        if (trimmed === '' || !Number.isFinite(finalPrice) || finalPrice < 0) {
            return {
                error: 'Please enter a valid price.',
                servicePercent,
                unitPrice: 0,
                serviceCharge: 0,
                subtotal: 0,
                vatAmount: 0,
                total: 0,
            };
        }

        const serviceRate = servicePercent / 100;
        const vatRate = VAT_PERCENT / 100;

        // Calculate the original price before charges
        const unitPrice = finalPrice / ((1 + serviceRate) * (1 + vatRate));
        // Calculate service charge
        const serviceCharge = unitPrice * serviceRate;
        // Calculate subtotal after service charge
        const subtotal = unitPrice + serviceCharge;
        // Calculate VAT on subtotal
        const vatAmount = subtotal * vatRate;
        // Final total
        const total = subtotal + vatAmount;

        return {
            error: '',
            servicePercent,
            unitPrice,
            serviceCharge,
            subtotal,
            vatAmount,
            total,
        };
    }, [companyRate, finalPriceInput, manualTrigger]);

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Dashboard', href: '/dashboard' },
                { title: 'Price Calculator' },
            ]}
        >
            <Head title="Restaurant Price Calculator" />

            <div className="mx-auto max-w-xl py-2 sm:py-4">
                <Card className="border shadow-sm">
                    <CardHeader className="space-y-1">
                        <CardTitle className="flex items-center justify-center gap-2 text-2xl font-bold">
                            <Calculator className="h-6 w-6 text-amber-600" />
                            <span>Restaurant Price Calculator</span>
                        </CardTitle>
                        <CardDescription className="text-center">
                            Reverse-calculate unit price, service charge, and 15% VAT from final menu price
                        </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-5">
                        <div className="space-y-2">
                            <Label htmlFor="company" className="font-semibold">
                                Select Company
                            </Label>
                            <Select value={companyRate} onValueChange={setCompanyRate}>
                                <SelectTrigger id="company" className="w-full">
                                    <SelectValue placeholder="Select Company" />
                                </SelectTrigger>
                                <SelectContent>
                                    {COMPANIES.map((company) => (
                                        <SelectItem key={company.value} value={company.value}>
                                            {company.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="finalPrice" className="font-semibold">
                                Final Menu Price (ETB)
                            </Label>
                            <Input
                                id="finalPrice"
                                type="number"
                                min="0"
                                step="0.01"
                                value={finalPriceInput}
                                onChange={(e) => setFinalPriceInput(e.target.value)}
                                placeholder="Enter final menu price"
                            />
                        </div>

                        <div className="rounded-lg bg-muted/50 px-4 py-3 text-sm space-y-1">
                            <div>
                                Service Charge: <strong id="serviceRate">{calculation.servicePercent}%</strong>
                            </div>
                            <div>
                                VAT: <strong>{VAT_PERCENT}%</strong>
                            </div>
                        </div>

                        <Button
                            type="button"
                            className="w-full"
                            onClick={() => setManualTrigger((c) => c + 1)}
                        >
                            Calculate Price
                        </Button>

                        {calculation.error && (
                            <p id="error" className="text-sm font-medium text-destructive">
                                {calculation.error}
                            </p>
                        )}

                        <div className="overflow-hidden rounded-lg border border-border">
                            <div className="bg-zinc-900 px-4 py-3 text-base font-semibold text-white dark:bg-zinc-800">
                                Calculation Results
                            </div>
                            <div className="divide-y divide-border text-sm">
                                <div className="flex items-center justify-between gap-3 px-4 py-3">
                                    <span>Unit Price Before Charges</span>
                                    <strong id="unitPrice" className="whitespace-nowrap text-right font-mono">
                                        {formatETB(calculation.unitPrice)}
                                    </strong>
                                </div>
                                <div className="flex items-center justify-between gap-3 px-4 py-3">
                                    <span>Service Charge</span>
                                    <strong id="serviceCharge" className="whitespace-nowrap text-right font-mono">
                                        {formatETB(calculation.serviceCharge)}
                                    </strong>
                                </div>
                                <div className="flex items-center justify-between gap-3 px-4 py-3">
                                    <span>Subtotal</span>
                                    <strong id="subtotal" className="whitespace-nowrap text-right font-mono">
                                        {formatETB(calculation.subtotal)}
                                    </strong>
                                </div>
                                <div className="flex items-center justify-between gap-3 px-4 py-3">
                                    <span>VAT ({VAT_PERCENT}%)</span>
                                    <strong id="vatAmount" className="whitespace-nowrap text-right font-mono">
                                        {formatETB(calculation.vatAmount)}
                                    </strong>
                                </div>
                                <div className="flex items-center justify-between gap-3 bg-amber-100/80 px-4 py-3 font-bold text-amber-950 dark:bg-amber-950/50 dark:text-amber-100">
                                    <span>Final Total</span>
                                    <strong id="finalTotal" className="whitespace-nowrap text-right font-mono">
                                        {formatETB(calculation.total)}
                                    </strong>
                                </div>
                            </div>
                        </div>

                        <p className="text-xs leading-relaxed text-muted-foreground">
                            Formula: Final Price = Unit Price × (1 + Service Charge) × (1 + VAT). VAT is calculated on
                            the unit price plus service charge.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

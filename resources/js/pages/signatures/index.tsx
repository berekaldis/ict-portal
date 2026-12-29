import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import React from 'react';

export default function SignatureExtractorPage() {
    return (
        <AppLayout breadcrumbs={[{ title: 'Sign', href: '/sign' }, { title: 'Signature Extractor' }]}>
            <Head title="AI Signature Extractor | Kaldis Coffee" />

            <div className="w-full h-[calc(100vh-5.5rem)] rounded-xl overflow-hidden border border-border/60 bg-background shadow-xs">
                <iframe
                    src="/sign/workspace"
                    title="AI Signature Extractor"
                    className="w-full h-full border-0"
                />
            </div>
        </AppLayout>
    );
}

import Link from 'next/link';
import {
  ArrowRight,
  FileCheck2,
  FileText,
  Lock,
  MessageSquareText,
  Quote,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { ReadoraLogo } from '@/components/layout/logo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const FEATURES = [
  {
    icon: Upload,
    title: 'Upload and organize documents',
    description:
      'Keep your PDFs structured with version tracking so updated policies cleanly supersede older files.',
  },
  {
    icon: MessageSquareText,
    title: 'Ask questions in natural language',
    description:
      'Query handbooks, contracts, and technical manuals conversationally without manual keyword hunting.',
  },
  {
    icon: FileCheck2,
    title: 'Answers grounded in your content',
    description:
      'Responses are generated strictly from retrieved document passages rather than unverified guesswork.',
  },
  {
    icon: Quote,
    title: 'Source citations & page numbers',
    description:
      'Every factual claim includes verifiable document titles, version numbers, and exact page references.',
  },
  {
    icon: Lock,
    title: 'Private by default',
    description:
      'Documents are stored in private buckets and isolated per user with Row Level Security.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Upload your PDFs',
    description:
      'Add PDF documents to your private workspace. Readora extracts text page by page while preserving metadata.',
  },
  {
    step: '02',
    title: 'Ask a question',
    description:
      'Select a document or search across your active library using natural-language prompts.',
  },
  {
    step: '03',
    title: 'Verify with citations',
    description:
      'Review concise answers paired with clickable document names and page numbers for instant verification.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <ReadoraLogo href="/" />
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-slate-900">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900">
              How it works
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main>
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="primary" className="mb-4">
              <ShieldCheck className="h-3.5 w-3.5" />
              Private Document Assistant
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
              Your documents, understood by AI.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              Upload your PDFs, ask questions in plain English, and receive grounded answers with
              exact document and page citations—built with strict per-user privacy.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" asChild>
                <Link href="/signup">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/login">Sign In</Link>
              </Button>
            </div>
          </div>

          {/* Product Preview Mockup */}
          <div className="mx-auto mt-14 max-w-4xl rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <FileText className="h-4 w-4 text-indigo-600" />
                <span>Product Preview — Grounded Document Chat</span>
              </div>
              <Badge variant="default">HR_Policy_2026.pdf · v2</Badge>
            </div>
            <div className="mt-4 space-y-4 text-sm">
              <div className="flex justify-end">
                <div className="max-w-md rounded-xl bg-indigo-600 px-4 py-2.5 text-white">
                  What is the annual leave allowance in the updated handbook?
                </div>
              </div>
              <div className="flex justify-start">
                <div className="max-w-xl space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-slate-800">
                  <p className="leading-relaxed">
                    Under Version 2 of the HR Policy, full-time employees receive{' '}
                    <span className="font-semibold text-slate-900">20 days</span> of paid annual
                    leave per calendar year, replacing the previous 15-day allowance.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs font-medium text-slate-500">Sources:</span>
                    <Badge variant="primary">HR_Policy_2026.pdf · v2 · Page 4</Badge>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="border-t border-slate-200 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                Built for accuracy, traceability, and privacy
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-base">
                Every workflow is designed so you can verify where an answer came from in seconds.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card key={feature.title}>
                    <CardHeader>
                      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <Icon className="h-4 w-4" />
                      </div>
                      <CardTitle>{feature.title}</CardTitle>
                      <CardDescription className="pt-1 leading-relaxed">
                        {feature.description}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="border-t border-slate-200 bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                How Readora works
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-base">
                Go from raw PDFs to cited answers in three straightforward steps.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {STEPS.map((item) => (
                <Card key={item.step}>
                  <CardContent className="pt-6">
                    <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                      Step {item.step}
                    </span>
                    <h3 className="mt-2 text-base font-semibold text-slate-900">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <ReadoraLogo href="/" />
          <p>Readora — Your documents, understood by AI.</p>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-slate-900">
              Sign In
            </Link>
            <Link href="/signup" className="hover:text-slate-900">
              Get Started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

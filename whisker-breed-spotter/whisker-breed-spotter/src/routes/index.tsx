import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, Camera, Check, ImagePlus, Lightbulb, ScanSearch, ShieldCheck, Sparkles } from "lucide-react";

import { CatAnalyzer } from "@/components/cat-analyzer";
import { Button } from "@/components/ui/button";

const description = "Discover your cat's breed from a photo. Upload an image or use your camera for a fast AI-powered breed prediction with Cat's Breed.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cat's Breed | Discover Your Cat's Breed" },
      { name: "description", content: description },
      { property: "og:title", content: "Cat's Breed | Discover Your Cat's Breed" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const steps = [
  {
    number: "01",
    icon: ImagePlus,
    title: "Add a photo",
    text: "Choose a clear photo from your device or capture one with your camera.",
  },
  {
    number: "02",
    icon: ScanSearch,
    title: "Let AI take a look",
    text: "Your photo goes to the Python recognition service for analysis.",
  },
  {
    number: "03",
    icon: Sparkles,
    title: "Meet the match",
    text: "See the predicted breed and a confidence score, then try another cat anytime.",
  },
];

function Index() {
  return (
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <a href="#top" className="flex items-center gap-2 rounded-full font-display text-2xl tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span aria-hidden="true" className="text-2xl">🐾</span>
          <span>Cat's Breed</span>
        </a>
        <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-6">
          <a href="#how-it-works" className="hidden rounded-full px-2 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:block">
            How it works
          </a>
          <Button asChild variant="outline" className="rounded-full border-primary/20 bg-card/70 px-5">
            <a href="#identifier">Identify a cat <ArrowDown /></a>
          </Button>
        </nav>
      </header>

      <main id="top">
        <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-16 lg:px-12 lg:pb-28 lg:pt-20">
          <div aria-hidden="true" className="absolute -left-24 top-16 -z-10 size-72 rounded-full bg-secondary/80 blur-3xl" />
          <div aria-hidden="true" className="absolute -right-20 bottom-0 -z-10 size-80 rounded-full bg-accent/70 blur-3xl" />
          <span aria-hidden="true" className="absolute right-[47%] top-8 hidden rotate-12 text-4xl opacity-30 lg:block">🐾</span>

          <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
            <div className="max-w-2xl text-center lg:text-left">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-card/70 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-primary shadow-soft">
                <Sparkles className="size-3.5" /> AI-powered cat recognition
              </div>
              <h1 className="font-display text-5xl leading-[1.04] tracking-[-0.025em] text-foreground sm:text-6xl lg:text-[4.6rem]">
                A little photo.<br />
                <span className="italic text-primary">A lot to discover.</span>
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg lg:mx-0">
                Curious about your cat's breed? Share a photo and let our recognition model reveal its closest match in just a few steps.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                <Button asChild size="lg" className="h-13 rounded-full px-7 text-sm font-semibold shadow-soft">
                  <a href="#identifier">Identify your cat <ArrowDown /></a>
                </Button>
                <Button asChild size="lg" variant="ghost" className="h-13 rounded-full px-7 text-sm">
                  <a href="#photo-tips"><Lightbulb /> Photo tips</a>
                </Button>
              </div>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-xs font-medium text-muted-foreground lg:justify-start">
                <span className="flex items-center gap-1.5"><Check className="size-4 text-primary" /> No sign-up</span>
                <span className="flex items-center gap-1.5"><Check className="size-4 text-primary" /> Upload or camera</span>
                <span className="flex items-center gap-1.5"><Check className="size-4 text-primary" /> Instant preview</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
              <div aria-hidden="true" className="absolute -right-4 -top-5 rotate-12 rounded-2xl bg-card px-4 py-2 text-sm font-semibold text-primary shadow-soft sm:-right-6">Made for cat lovers 🐾</div>
              <CatAnalyzer />
            </div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-6 border-y border-border/70 bg-card/55 px-5 py-20 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Simple by design</p>
              <h2 className="mt-3 font-display text-4xl text-foreground sm:text-5xl">From whiskers to answers</h2>
              <p className="mt-4 leading-7 text-muted-foreground">Three easy steps. One very interesting cat.</p>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {steps.map((step) => (
                <article key={step.number} className="group rounded-3xl border border-border/80 bg-background p-7 shadow-soft transition-transform hover:-translate-y-1">
                  <div className="flex items-center justify-between">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                      <step.icon className="size-5" strokeWidth={1.8} />
                    </span>
                    <span className="font-display text-3xl text-primary/25">{step.number}</span>
                  </div>
                  <h3 className="mt-7 text-lg font-bold text-foreground">{step.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="photo-tips" className="scroll-mt-6 px-5 py-20 sm:px-8 lg:px-12">
          <div className="relative mx-auto grid max-w-6xl overflow-hidden rounded-[2rem] bg-primary px-7 py-10 text-primary-foreground shadow-card sm:px-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:px-14 lg:py-12">
            <span aria-hidden="true" className="absolute -bottom-8 -left-4 -rotate-12 text-[9rem] opacity-10">🐾</span>
            <div className="relative">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-foreground/70">Better photos, better matches</p>
              <h2 className="mt-3 font-display text-4xl sm:text-5xl">Say cheese, little paws.</h2>
            </div>
            <div className="relative mt-8 grid gap-5 sm:grid-cols-3 lg:mt-0">
              {["Face clearly visible", "Soft, bright lighting", "One cat per photo"].map((tip) => (
                <div key={tip} className="flex items-start gap-3 text-sm leading-6">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15"><Check className="size-3.5" /></span>
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/70 px-5 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div>
            <p className="font-display text-xl">🐾 Cat's Breed</p>
            <p className="mt-1 text-xs text-muted-foreground">For curious humans and their mysterious cats.</p>
          </div>
          <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 text-primary" /> No accounts. No photo gallery. Just a prediction.</p>
        </div>
      </footer>
    </div>
  );
}

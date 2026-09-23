import { buttonVariants } from "@app/ui/components/button";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import {
  MotionDiv,
  MotionH1,
  MotionP,
  MotionSection,
} from "./components/motion";
import { CatalogCard } from "./components/CatalogCard";
import { catalog } from "./lib/catalog";

const fadeInUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

export default function Home() {
  const featured = catalog.slice(0, 2);

  return (
    <main className="mx-auto w-full max-w-3xl px-6">
      <MotionSection
        className="flex flex-col gap-6 py-20 sm:py-28"
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
      >
        <MotionH1
          className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight sm:text-5xl"
          variants={fadeInUp}
        >
          <span className="sr-only">Toppenberg &amp; Niemann — </span>
          A DJ duo for weddings, club nights, and private events.
        </MotionH1>
        <MotionP
          className="max-w-xl text-lg leading-relaxed text-muted-foreground"
          variants={fadeInUp}
        >
          Book us for a set built around your crowd.
        </MotionP>
        <MotionDiv className="flex items-center gap-3 pt-2" variants={fadeInUp}>
          <Link href="/catalog" className={buttonVariants({ variant: "default" })}>
            View catalog
            <ArrowRight className="size-4" />
          </Link>
          <Link href="/about" className={buttonVariants({ variant: "outline" })}>
            About us
          </Link>
        </MotionDiv>
      </MotionSection>

      <MotionSection
        className="flex flex-col gap-6 border-t py-16 sm:py-20"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={staggerContainer}
      >
        <MotionDiv className="flex flex-col gap-1" variants={fadeInUp}>
          <h2 className="text-2xl font-semibold tracking-tight">
            What we play
          </h2>
          <p className="text-sm text-muted-foreground">
            A couple of the event types we book most often
          </p>
        </MotionDiv>

        <MotionDiv
          className="grid gap-4 sm:grid-cols-2"
          variants={staggerContainer}
        >
          {featured.map((item, index) => (
            <MotionDiv key={item.slug} variants={fadeInUp}>
              <CatalogCard item={item} eager={index === 0} />
            </MotionDiv>
          ))}
        </MotionDiv>

        <MotionDiv variants={fadeInUp}>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            View full catalog
            <ArrowRight className="size-4" />
          </Link>
        </MotionDiv>
      </MotionSection>
    </main>
  );
}

import Image from "next/image";
import { getDictionary } from "../../lib/dictionary";
import type { Lang } from "../../lib/i18n";

// Four stages, four photographs of different shapes, stepping across the grid as the night does.
// Each paragraph sits beside its picture in the room the step leaves.
const stages = [
  { src: "/gear/truss/large-virtural-stage.jpg", ratio: "aspect-[3/4]", photo: "lg:col-start-1 lg:col-span-4", text: "lg:col-start-6 lg:col-span-4", mobile: "w-full" },
  { src: "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_049.jpg", ratio: "aspect-square", photo: "lg:col-start-4 lg:col-span-4", text: "lg:col-start-9 lg:col-span-4", mobile: "w-[62%] self-end" },
  { src: "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_010.jpg", ratio: "aspect-[16/10]", photo: "lg:col-start-8 lg:col-span-5", text: "lg:col-start-2 lg:col-span-4 lg:row-start-1 lg:text-right lg:justify-self-end", mobile: "w-[78%]" },
  { src: "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_100.jpg", ratio: "aspect-[4/5]", photo: "lg:col-start-3 lg:col-span-4", text: "lg:col-start-8 lg:col-span-4", mobile: "w-full" },
];

export function HowItWorks({ lang }: { lang: Lang }) {
  const { how } = getDictionary(lang).home;
  return (
    <section className="frame pb-[12vh] pt-[10vh]">
      <h2
        data-reveal
        className="step-head max-w-[18ch] pb-20 lg:ml-[50%] lg:pb-28"
      >
        {how.heading}
      </h2>
      <div className="flex flex-col gap-24 lg:gap-40">
        {how.steps.map((step, i) => {
          const s = stages[i];
          return (
            <div key={step.lead} className="flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-8">
              <div
                data-reveal
                className={`relative overflow-hidden ${s.ratio} ${s.mobile} ${s.photo} lg:w-auto lg:self-auto lg:row-start-1`}
              >
                <Image
                  src={s.src}
                  alt={step.alt}
                  fill
                  className="object-cover"
                  sizes="(min-width: 1024px) 34vw, 80vw"
                />
              </div>
              <p
                data-reveal
                style={{ "--d": "120ms" } as React.CSSProperties}
                className={`max-w-[36ch] text-lg ${s.mobile.includes("self-end") ? "self-end w-[62%]" : s.mobile === "w-[78%]" ? "w-[78%]" : ""} ${s.text} lg:row-start-1 lg:w-auto`}
              >
                <strong className="font-semibold">{step.lead}</strong> {step.body}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

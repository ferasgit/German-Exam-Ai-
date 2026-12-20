"use client";

import { useRouter } from "next/navigation";
import { useStudentData } from "@/components/students/StudentContext";

interface HubCard {
  id: string;
  badge: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  skills: string;
  actionLabel: string;
  href: string;
}

const HUB_CARDS: HubCard[] = [
  {
    id: "practice",
    badge: "5 Core Skills",
    title: "Practice",
    description:
      "Train Reading, Writing, Listening, Speech, and Debate with instant AI mistake detection and corrections.",
    image: "/images/practice-card.png",
    imageAlt: "German Practice Modules",
    skills: "Reading • Writing • Listening • Speech • Debate",
    actionLabel: "Open →",
    href: "/students/Practise",
  },
  {
    id: "activity",
    badge: "Unlimited XP",
    title: "Activity",
    description:
      "Explore the German–English dictionary, flip 3D flashcards for active recall, and play Article Sprint.",
    image: "/images/activity-card.png",
    imageAlt: "German Learning Activities",
    skills: "Dictionary • Flashcards • Mini-Games",
    actionLabel: "Play →",
    href: "/students/Activity",
  },
  {
    id: "exam",
    badge: "Goethe & telc AI",
    title: "Exam Simulator",
    description:
      "Enter the live multi-stage voice simulation with AI Examiner Rachel under real exam timing and scoring.",
    image: "/images/exam-card.png",
    imageAlt: "AI Exam Simulator",
    skills: "A1–B2 • Live Voice • AI Scoring",
    actionLabel: "Enter →",
    href: "/exam/Mode",
  },
];

export default function StudentHubPage() {
  const router = useRouter();
  const { data, loading } = useStudentData();

  const firstName = data?.student.name?.split(" ")[0] || "Student";

  return (
    <div className="st-hub-stack">
      <div className="st-hub-intro">
        <div>
          <span className="st-eyebrow">Practice Hub</span>
          <h1 className="st-page-title">
            {loading ? "Welcome back" : `Welcome back, ${firstName}`}
          </h1>
          <p className="st-page-sub">
            Choose a studio to train core German skills, build vocabulary XP, or run a live AI mock exam.
          </p>
        </div>

        <div className="st-meta-chip">
          <span>{data?.student.targetLevel || "B1"} Track</span>
          <span>·</span>
          <span>{data?.student.batchName || "General"}</span>
        </div>
      </div>

      <div className="st-portal-grid">
        {HUB_CARDS.map((card) => (
          <div
            key={card.id}
            role="button"
            tabIndex={0}
            onClick={() => router.push(card.href)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                router.push(card.href);
              }
            }}
            className={`st-portal-card theme-${card.id}`}
          >
            <div className="st-card-top">
              <span className="st-card-badge">{card.badge}</span>
              <span className="st-card-arrow">&rarr;</span>
            </div>

            <div className="st-card-art">
              <img
                src={card.image}
                alt={card.imageAlt}
                className="st-card-img"
              />
            </div>

            <div>
              <div className="st-card-body">
                <h2 className="st-card-title">{card.title}</h2>
                <p className="st-card-desc">{card.description}</p>
              </div>

              <div className="st-card-footer">
                <span>{card.skills}</span>
                <span className="st-card-action">{card.actionLabel}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import React, { useState, useRef } from "react";
import { 
  GraduationCap, BookOpen, Send, Sparkles, Copy, Check, Download,
  Code, Calculator, Layers, RefreshCw, XCircle, ArrowRight,
  HelpCircle, Languages, FileText, CheckCircle, Lightbulb, Terminal
} from "lucide-react";
import OmniSpiralLoader from "./OmniSpiralLoader";

interface StudentAssistantViewProps {
  theme: 'light' | 'dark';
}

export type MarkWeight = '2-mark' | '5-mark' | '10-mark' | 'code-output' | 'viva' | 'lab-record';
export type EducationLevel = 'school' | 'intermediate' | 'undergrad' | 'competitive' | 'postgrad';

const SUBJECT_CATEGORIES = [
  {
    group: "Computing & IT",
    subjects: [
      "Computer Science & Programming (C, C++, Java, Python, JS, SQL)",
      "Data Structures & Algorithms (DSA)",
      "Artificial Intelligence & Machine Learning (AI/ML)",
      "Data Science & Analytics",
      "Quantum Computing",
      "Operating Systems & Linux",
      "Database Management Systems (DBMS & SQL)",
      "Computer Networks & Cyber Security",
      "Software Engineering & System Design"
    ]
  },
  {
    group: "Pure Sciences & Math",
    subjects: [
      "Mathematics & Statistics (Calculus, Linear Algebra, Probability)",
      "Applied Physics (Mechanics, Electromagnetism, Quantum)",
      "Chemistry (Organic, Inorganic, Physical)",
      "Biology & Environmental Science"
    ]
  },
  {
    group: "Engineering Branches",
    subjects: [
      "Electrical & Electronics Engineering (EEE/ECE)",
      "Mechanical & Automobile Engineering",
      "Civil & Structural Engineering",
      "Chemical & Biotechnology Engineering"
    ]
  },
  {
    group: "Humanities & Social Sciences",
    subjects: [
      "English Grammar, Communication & Essay Writing",
      "History, Geography & General Knowledge (GK)",
      "Civics, Polity & Constitution",
      "Economics & Public Finance"
    ]
  },
  {
    group: "Commerce & Management",
    subjects: [
      "Accounting & Financial Management",
      "Business Studies & Entrepreneurship",
      "Marketing & Operations Research"
    ]
  },
  {
    group: "Research & Practicals",
    subjects: [
      "Lab Experiments & Practical Viva Voce",
      "Project Synopsis & Thesis Report Writing"
    ]
  }
];

const QUICK_PRACTICE_PROMPTS = [
  { title: "QuickSort Algorithm (C/Python)", prompt: "Explain QuickSort algorithm with step-by-step trace, code implementation, and expected output.", subject: "Data Structures & Algorithms (DSA)" },
  { title: "Photosynthesis for 5 Marks", prompt: "Explain the light and dark reactions of photosynthesis with key chemical equation and diagram explanation for 5 marks.", subject: "Biology & Environmental Science" },
  { title: "Newton's Laws for 10 Marks", prompt: "State and derive Newton's Three Laws of Motion with free body diagrams and real-world engineering examples for 10 marks.", subject: "Applied Physics (Mechanics, Electromagnetism, Quantum)" },
  { title: "Pointers in C (English + Telugu)", prompt: "Explain Pointers, memory addresses, and dereferencing in C programming with code examples in simple English and Telugu.", subject: "Computer Science & Programming (C, C++, Java, Python, JS, SQL)", telugu: true },
  { title: "Ohm's & Kirchhoff's Laws", prompt: "Explain Ohm's Law, KCL, and KVL with circuit diagrams and a step-by-step solved numerical problem for 10 marks.", subject: "Electrical & Electronics Engineering (EEE/ECE)" },
  { title: "Database Normalization (1NF to BCNF)", prompt: "Explain 1NF, 2NF, 3NF, and BCNF with student database table examples and anomaly reduction for 10 marks.", subject: "Database Management Systems (DBMS & SQL)" }
];

export default function StudentAssistantView({ theme }: StudentAssistantViewProps) {
  const isDark = theme === "dark";

  const [question, setQuestion] = useState("");
  const [subject, setSubject] = useState(SUBJECT_CATEGORIES[0].subjects[0]);
  const [level, setLevel] = useState<EducationLevel>('undergrad');
  const [markType, setMarkType] = useState<MarkWeight>('5-mark');
  const [teluguBilingual, setTeluguBilingual] = useState<boolean>(false);
  const [solution, setSolution] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Fast streaming academic solution engine
  const handleSolve = async (promptOverride?: string, subjectOverride?: string, teluguOverride?: boolean) => {
    const textToSolve = promptOverride || question;
    if (!textToSolve.trim()) return;

    const activeSubject = subjectOverride || subject;
    const isTelugu = teluguOverride !== undefined ? teluguOverride : teluguBilingual;

    // Abort previous in-flight request if user submits anew
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setSolution("");

    const rubricInstruction = 
      markType === '2-mark' 
        ? "Format as an exact 2-MARK University Answer: Crisp definition, primary formula/law, key condition. Strictly high-scoring (2/2 marks), no fluff."
        : markType === '5-mark'
        ? "Format as a 5-MARK University Answer: Point-wise structured explanation, 4-5 numbered key concepts, formulas or code snippet, text diagram sketch."
        : markType === '10-mark'
        ? "Format as a comprehensive 10-MARK University Essay: 1. Introduction & Definition, 2. Working Principle & Governing Formulas, 3. Step-by-Step Derivation/Workflow, 4. Text Diagram/Architecture Sketch, 5. Solved Example / Code with Expected Output, 6. Advantages & Limitations, 7. Summary."
        : markType === 'code-output'
        ? "Provide clean, standard-compliant code with step-by-step trace of execution, line-by-line explanation, and exact expected terminal/console output."
        : markType === 'viva'
        ? "Provide the Top 5 Examiner Viva Voce questions with crisp, direct, confident student responses."
        : "Format as an Official Laboratory Practical Record: Aim, Apparatus/Software Required, Theory/Principle, Algorithm/Procedure, Result.";

    const languageInstruction = isTelugu
      ? "BILINGUAL REQUIREMENT: Explain difficult concepts in both simple English and simple Telugu (తెలుగు వివరణ) side-by-side so the student grasps the intuition clearly."
      : "Explain in simple, clear, professional language adapted to student's level.";

    const academicPrompt = `[Comprehensive Academic Study & Examination Platform]
Subject: ${activeSubject}
Education Level: ${level.toUpperCase()}
Format: ${rubricInstruction}
Language: ${languageInstruction}

Student Question / Problem:
"${textToSolve}"

Strict Academic Standards:
- Answer directly and factually without generic conversational introductions.
- Show formulas, steps, program code, and exact outputs where relevant.
- Ensure accuracy based on standard university syllabi (AICTE, UGC, CBSE, state engineering boards).`;

    try {
      const response = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: academicPrompt,
          conversationId: "academic-study-session",
          history: []
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("ReadableStream not supported");

      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith("data: ")) {
            const dataStr = trimmed.slice(6);
            if (dataStr === "[DONE]") break;
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.text) {
                accumulated += parsed.text;
                setSolution(accumulated);
              } else if (parsed.error) {
                let errorMsg = "The AI service is experiencing high demand. Please try again.";
                try {
                  const inner = typeof parsed.error === "string" ? JSON.parse(parsed.error) : parsed.error;
                  if (inner?.error?.message) {
                    errorMsg = typeof inner.error.message === "string" && inner.error.message.startsWith("{")
                      ? JSON.parse(inner.error.message)?.error?.message || errorMsg
                      : inner.error.message;
                  }
                } catch {}
                accumulated = `⚠️ **Academic AI Notice:** ${errorMsg}\n\nPlease click **"Solve with Academic AI"** to retry.`;
                setSolution(accumulated);
                break;
              }
            } catch {
              // Non-JSON SSE control frame
            }
          }
        }
      }
    } catch (err: any) {
      if (err.name === "AbortError") {
        console.log("Academic query cancelled by student.");
      } else {
        console.error("Study helper stream error:", err);
        setSolution("Service connection interrupted. Please check your network and retry.");
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!solution) return;
    navigator.clipboard.writeText(solution);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!solution) return;
    const blob = new Blob([solution], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `OMNI-Study-Note-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 select-none" id="omni-study-platform">
      
      {/* Header */}
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35 mb-2">
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Complete Study & Academic Learning Platform</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black font-display tracking-tight text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
          <span>University & School Academic Assistant</span>
        </h1>
        <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 max-w-3xl leading-relaxed">
          Comprehensive step-by-step solver across Mathematics, Physics, Chemistry, Biology, Computer Science, Engineering, Commerce, and Languages. Formatted strictly for 2-mark, 5-mark, 10-mark, code with outputs, and bilingual Telugu explanations.
        </p>
      </div>

      {/* Input Configuration Box */}
      <div className={`p-5 sm:p-6 rounded-2xl border mb-6 space-y-4 backdrop-blur-xl ${
        isDark ? "bg-white dark:bg-dark-surface-container border-[var(--omni-accent)]/35" : "bg-white border-light-outline-variant dark:border-dark-outline-variant shadow-sm"
      }`}>
        
        {/* Row 1: Subject Category & Specific Field */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label className="text-[11px] font-bold omni-accent-text uppercase tracking-wider block mb-1.5">
              Subject & Domain
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full py-2.5 px-3 rounded-xl border text-xs font-semibold outline-none cursor-pointer bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface focus:border-[var(--omni-accent)]/35"
            >
              {SUBJECT_CATEGORIES.map((cat) => (
                <optgroup key={cat.group} label={cat.group}>
                  {cat.subjects.map((sub) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold omni-accent-text uppercase tracking-wider block mb-1.5">
              Target Academic Level
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as EducationLevel)}
              className="w-full py-2.5 px-3 rounded-xl border text-xs font-semibold outline-none cursor-pointer bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface focus:border-[var(--omni-accent)]/35"
            >
              <option value="school">School (Classes 6–10 / CBSE / State)</option>
              <option value="intermediate">Junior College / Intermediate (11th & 12th)</option>
              <option value="undergrad">Undergraduate University (B.Tech / B.Sc / B.Com)</option>
              <option value="competitive">Competitive Exams (JEE / NEET / UPSC / GATE)</option>
              <option value="postgrad">Postgraduate & Professional</option>
            </select>
          </div>
        </div>

        {/* Row 2: Exam Rubric Format Buttons */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold omni-accent-text uppercase tracking-wider">
              Grading Rubric / Answer Format
            </label>
            <button
              type="button"
              onClick={() => setTeluguBilingual(!teluguBilingual)}
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border transition-all cursor-pointer flex items-center gap-1.5 ${
                teluguBilingual
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold"
                  : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{teluguBilingual ? "Telugu + English Active" : "Enable Telugu Bilingual (తెలుగు)"}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
            {[
              { id: '2-mark' as MarkWeight, label: "2-Mark Answer", desc: "Short, crisp, full marks" },
              { id: '5-mark' as MarkWeight, label: "5-Mark Answer", desc: "Structured points & formula" },
              { id: '10-mark' as MarkWeight, label: "10-Mark Essay", desc: "Deep derivation & diagram" },
              { id: 'code-output' as MarkWeight, label: "Code + Output", desc: "Line-by-line & result" },
              { id: 'viva' as MarkWeight, label: "Viva Voce Q&A", desc: "Top 5 oral exam queries" },
              { id: 'lab-record' as MarkWeight, label: "Lab Record", desc: "Aim, theory, procedure" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMarkType(m.id)}
                className={`p-2 rounded-xl text-center transition-all cursor-pointer border ${
                  markType === m.id
                    ? "omni-accent-bg border-[var(--omni-accent)]/35 shadow-md font-bold"
                    : "bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-white dark:hover:bg-dark-surface-container"
                }`}
              >
                <div className="text-xs font-bold">{m.label}</div>
                <div className="text-[9px] opacity-75 truncate">{m.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Row 3: Question Textarea */}
        <div>
          <label className="text-[11px] font-bold omni-accent-text uppercase tracking-wider block mb-1.5">
            Your Syllabus Question, Problem, or Code
          </label>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Type your exam question, textbook numerical, algorithm, derivation, or concept to explain (e.g. 'Derive Schrödinger wave equation', 'Write Python binary search with output', 'Explain Photosynthesis for 5 marks')..."
            rows={3}
            className="w-full p-3.5 rounded-xl border text-xs sm:text-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant outline-none focus:border-[var(--omni-accent)]/35 resize-none transition-colors"
          />
        </div>

        {/* Action Button Row */}
        <div className="flex items-center justify-between pt-1">
          <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Real-time streamed solution with verified academic rubrics.</span>
          </div>

          <div className="flex items-center gap-2">
            {loading && (
              <button
                type="button"
                onClick={handleCancel}
                className="px-3.5 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-rose-950/40 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-rose-300 border border-light-outline-variant dark:border-dark-outline-variant text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5 text-rose-400" />
                <span>Cancel</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSolve()}
              disabled={loading || !question.trim()}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[var(--omni-accent)] via-[var(--omni-accent)] to-[var(--omni-accent-hover)] hover:from-[var(--omni-accent)] hover:to-[var(--omni-accent-hover)] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 cursor-pointer transition-all"
            >
              {loading ? (
                <span>Streaming Solution...</span>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Solve with Academic AI</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Quick Syllabus Practice Chips */}
      <div className="mb-6">
        <div className="text-[11px] font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider mb-2">
          One-Click Practice Syllabus Questions
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {QUICK_PRACTICE_PROMPTS.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setQuestion(item.prompt);
                setSubject(item.subject);
                if (item.telugu) setTeluguBilingual(true);
                handleSolve(item.prompt, item.subject, item.telugu);
              }}
              className="p-3 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-[var(--omni-accent)]/35 text-left transition-all hover:-translate-y-0.5 cursor-pointer group"
            >
              <div className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface group-hover:omni-accent-text transition-colors flex items-center justify-between">
                <span>{item.title}</span>
                <ArrowRight className="w-3 h-3 text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:omni-accent-text" />
              </div>
              <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 line-clamp-1">{item.subject}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Streaming / Result Area */}
      {loading && !solution && (
        <div className="py-12 flex flex-col items-center justify-center">
          <OmniSpiralLoader />
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-3 font-medium">Synthesizing university-grade answer...</p>
        </div>
      )}

      {solution && (
        <div className={`p-6 sm:p-7 rounded-2xl border space-y-4 backdrop-blur-xl animate-in fade-in duration-200 ${
          isDark ? "bg-white dark:bg-dark-surface-container border-[var(--omni-accent)]/35" : "bg-white border-light-outline-variant dark:border-dark-outline-variant shadow-md"
        }`}>
          {/* Solution Header Bar */}
          <div className="flex items-center justify-between pb-3 border-b border-[var(--omni-accent)]/35">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider omni-accent-text">
                Verified Examination Solution • {markType.toUpperCase()}
              </span>
              {teluguBilingual && (
                <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  Telugu + English
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline dark:hover:border-dark-outline flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Copy solution"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline dark:hover:border-dark-outline flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Download as Markdown study note"
              >
                <Download className="w-3.5 h-3.5 omni-accent-text" />
                <span>Save</span>
              </button>
            </div>
          </div>

          {/* Solution Body */}
          <div className="text-sm sm:text-base leading-relaxed text-light-on-surface dark:text-dark-on-surface whitespace-pre-wrap font-sans selection:bg-[var(--omni-accent-soft)]">
            {solution}
          </div>

          {/* Academic Footer Guarantee */}
          <div className="mt-4 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>Structured for academic marking rubrics & examination standards.</span>
            <span className="font-mono omni-accent-text">OMNI Academic Engine</span>
          </div>
        </div>
      )}

    </div>
  );
}

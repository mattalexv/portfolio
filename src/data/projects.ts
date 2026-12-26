export type Section = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export type Project = {
  id: string;
  title: string;
  year: string;
  kind: "Software" | "Data" | "Coursework";
  tagline: string;
  monogram: string;
  tone: string;
  cover?: string;
  coverAlt?: string;
  coverFit?: "cover" | "contain";
  photos?: { src: string; alt: string }[];
  summary: string[];
  tech: string[];
  links?: { label: string; href: string }[];
  story?: Section;
  explanation?: Section[];
  results?: {
    image: string;
    alt: string;
    caption: string;
    metrics: { label: string; value: string }[];
  };
};

export const profile = {
  name: "Matthew Valdez",
  role: "Biomedical engineering student · builder",
  location: "Washington, DC · Gaithersburg, MD",
  intro:
    "I'm a biomedical engineering student at The Catholic University of America who likes turning messy real-world data into something you can actually look at and argue with. Below are the projects I've built so far — coursework, lab work, and things that started as a question at a drive-thru window.",
  email: "valdezmatthewbme@gmail.com",
  linkedin: "https://www.linkedin.com/in/matthew-valdez-67118a422/",
  resumeUrl: "Matthew-Valdez-Resume.pdf",
};

export const projects: Project[] = [
  {
    id: "ecg-matlab",
    title: "ECG Signal Analysis in MATLAB",
    year: "2026",
    kind: "Data",
    tagline: "Filtering a raw ECG, finding every heartbeat, and turning the gaps between beats into heart rate and HRV numbers.",
    monogram: "ECG",
    tone: "#1f3b34",
    cover: "images/ecg-results.webp",
    coverAlt:
      "Four stacked MATLAB plots: raw ECG for 120 seconds, the filtered signal with red detected-beat markers, a Pan-Tompkins energy envelope with a threshold line, and a tachogram of RR intervals.",
    coverFit: "contain",
    summary: [
      "This was my first attempt at using MATLAB on real physiological data instead of a problem set. I took a 120-second Lead II ECG recording, ran it through a Pan–Tompkins style beat detector, and ended up with a heart rate of 74.0 bpm, an SDNN of 32.1 ms and an RMSSD of 43.7 ms.",
      "The point wasn't the numbers — it was learning that a squiggly line can be turned into a pipeline: filter it, square it, integrate it, threshold it, time the gaps, and describe the rhythm statistically. I could get the code to run long before I could explain what it meant, which is the part this page is really about.",
    ],
    tech: ["MATLAB", "Pan–Tompkins", "Band-pass filtering", "Peak detection", "HRV metrics"],
    story: {
      heading: "How it started",
      paragraphs: [
        "I wanted a reason to open MATLAB that wasn't a calculus assignment. Everything I had written up to that point plotted functions I already knew the answer to, so the output never surprised me.",
        "An ECG is the opposite: it's a real recording of a real heart, full of baseline drift and noise, and the answer isn't printed anywhere. If the code worked, a number would come out that nobody had written down for me — so it was a fair test of whether I had actually learned anything.",
        "I picked the MIT-BIH style Lead II (MLII) record, wrote the four-stage pipeline, and got the plots at the top of this page. Getting them took a lot of help: AI to untangle indexing and filter-call errors, and professors to tell me whether what I was looking at made any sense.",
      ],
    },
    explanation: [
      {
        heading: "What it actually does",
        paragraphs: [
          "The script takes one 120-second ECG record and answers a single question: when did each heartbeat happen? Everything else — the heart rate, the tachogram, the variability numbers — is downstream of that one answer.",
          "It runs in four stages, one per panel of the results figure.",
        ],
        bullets: [
          "Stage 1 — Load the raw signal. Panel 1 is untouched Lead II data: 120 seconds, amplitude in millivolts, roughly 150 sharp spikes. The spikes are QRS complexes (ventricular contraction); the smaller bumps between them are P and T waves. The wavy baseline is drift and noise.",
          "Stage 2 — Band-pass filter at 5–15 Hz. Most of the QRS energy sits in this band, while breathing drift lives well below it and muscle/electrical noise lives above it. Panel 2 is the filtered trace for the first 10 seconds, with the QRS spikes now clean and the baseline flat.",
          "Stage 3 — Square and integrate. Squaring makes every slope positive and exaggerates the steep QRS edges; a moving-window sum then turns each spike into a single smooth hump. Panel 3 is that energy envelope, and the dashed line is the threshold. Every crossing above it marks one beat.",
          "Stage 4 — Time the gaps. The distance between consecutive detected beats is an RR interval (milliseconds). Plotting every RR interval against time gives the tachogram in panel 4, and the statistics of those intervals give the numbers in its title.",
        ],
      },
      {
        heading: "How we came up with the idea",
        paragraphs: [
          "There wasn't a single moment — it came out of wanting coursework to stop being the only place MATLAB lived. I'm a biomedical engineering student, so the heart is the obvious place to point a signal-processing exercise: it's electrical, it's periodic, and it produces data I can download instead of generate.",
          "The Pan–Tompkins algorithm was the obvious method to try, because it's the classic answer to \"how do you find a heartbeat in noise?\" and it breaks into pieces I could understand one at a time: filter, square, integrate, threshold. Each stage has a plot I could look at, which meant I could debug the pipeline visually instead of staring at an error message.",
          "The honest version of the idea is: I wanted to see if I could reproduce a known result from scratch, and I wanted a project that would force me to learn the parts of MATLAB that aren't in a textbook — reading a data file, writing functions, handling arrays at real sample rates, and checking my own output instead of trusting it.",
        ],
      },
      {
        heading: "What I didn't understand at the time",
        paragraphs: [
          "At the point I got this running, I could read every line of code and still not tell you what the output meant. I knew the script had found beats because the red circles sat on the spikes, but \"74 bpm\" and \"SDNN 32.1 ms\" were just numbers on an axis. If someone had asked whether 74 was good, or whether 32 ms of variability was normal, I would have guessed.",
          "That gap is the most useful thing I took from the project. The code and the science are separate skills: one is getting MATLAB to do what you intended, the other is knowing whether what it did is correct and what it implies about a person. AI and my professors split that work with me — AI helped me fix the mechanics (array indexing, filter design, window lengths), and professors helped me check whether the output was physically sensible.",
        ],
      },
      {
        heading: "What the results mean, roughly",
        paragraphs: [
          "The interpretation below is deliberately cautious: this is one two-minute record, not a clinical measurement, and a single short strip can't tell you much about a person's heart. But it can tell you whether the detector worked and what the rhythm looked like while it ran.",
        ],
        bullets: [
          "Heart rate 74.0 bpm. The mean RR interval is about 810 ms, and 60 / 0.810 ≈ 74. That sits comfortably inside the usual 60–100 bpm resting range for an adult, which makes sense for someone sitting still during a recording.",
          "About 150 beats in 120 seconds. 74 bpm × 2 minutes ≈ 148 beats, so the count in panel 1 and the rate in panel 4 agree with each other. That agreement is the first real check that the detector isn't systematically double-counting or skipping beats.",
          "SDNN 32.1 ms. SDNN is the standard deviation of all the RR intervals — a rough measure of how much the heart rate moved around during the strip. Larger means more beat-to-beat variation.",
          "RMSSD 43.7 ms. RMSSD looks at the difference between each pair of neighbouring intervals, which is why it responds mostly to short-term, beat-to-beat changes (largely vagal, breathing-related). Here RMSSD is larger than SDNN, which suggests most of the variation in this strip is fast rather than slow — but in a two-minute window that is also exactly what a handful of detector mistakes would look like.",
          "The caveat I'd put first: clinical HRV reference values come from 24-hour recordings, so 32 ms over two minutes is not comparable to a 24-hour SDNN number, and it shouldn't be read as \"low\" or \"high\" in any diagnostic sense.",
        ],
      },
      {
        heading: "Where the pipeline is visibly wrong",
        paragraphs: [
          "Panel 4 shows a spike almost immediately: one RR interval collapses to roughly 650 ms and the next jumps to about 1000 ms before the trace settles around 800 ms. A real heart doesn't change rate that abruptly and then recover, so the honest reading is a detection error — probably one beat counted twice followed by a missed one, or a noise burst crossing the threshold.",
          "Panel 2 shows a milder version of the same thing: the first beat right at t = 0 is missed, because the moving-window integrator needs time to fill and the threshold needs history before it can adapt. That's an edge effect of starting the record cold.",
          "Neither error changes the headline number much — the mean absorbs them — but both would corrupt a variability measure, because SDNN and RMSSD are built out of exactly those interval differences. That's the difference between \"the code ran\" and \"the measurement is trustworthy.\"",
        ],
      },
      {
        heading: "What I'd do next",
        bullets: [
          "Validate against the database's own beat annotations and report sensitivity and positive predictive value, instead of eyeballing red circles.",
          "Add a refractory period (no second beat within ~200 ms) plus a search-back step so one beat can't be counted twice and a dropped one can be recovered.",
          "Filter RR intervals before computing HRV: discard any interval more than ~20% away from the local median, and say how many were discarded.",
          "Run the same pipeline across every record in the set, not one, and report error per record so the result isn't a lucky strip.",
          "Compare against published 24-hour HRV norms, or state clearly that a two-minute SDNN has no clinical reference range.",
        ],
      },
    ],
    results: {
      image: "images/ecg-results.webp",
      alt:
        "Four-panel MATLAB figure: raw Lead II ECG over 120 seconds, the 5–15 Hz filtered signal with red detected-beat markers over the first 10 seconds, the Pan-Tompkins energy envelope with a threshold line, and a tachogram of RR intervals with HR 74.0 bpm, SDNN 32.1 ms and RMSSD 43.7 ms.",
      caption:
        "Output of the MATLAB pipeline. Panel 2's red circles are the detected beats; panel 3's dashed line is the detection threshold; panel 4 is the RR-interval series the HRV numbers are computed from. Note the early spike in panel 4 — a detection artifact, not physiology.",
      metrics: [
        { label: "Recording", value: "120 s Lead II (MLII)" },
        { label: "Beats detected", value: "≈150" },
        { label: "Heart rate", value: "74.0 bpm" },
        { label: "SDNN", value: "32.1 ms" },
        { label: "RMSSD", value: "43.7 ms" },
        { label: "Filter band", value: "5–15 Hz" },
      ],
    },
  },
  {
    id: "ledgerline",
    title: "Ledgerline",
    year: "2025",
    kind: "Software",
    tagline: "A receipt scanner that turns a drawer of fast-food receipts into numbers about what sells, and when.",
    monogram: "LL",
    tone: "#b4552d",
    summary: [
      "Ledgerline started at the McDonald's drive-thru window, where every order ends with a receipt that immediately goes in the trash. Each one is a tiny record of what was bought, at what time, for how much — and hundreds of them together describe a shift better than anyone's memory does.",
      "The app scans a receipt, reads the line items with OCR, and stores them so they can be aggregated: revenue by hour, items sold per hour, the top seller in each hour, and a rough prediction of what the rest of the day will look like.",
    ],
    tech: ["TypeScript", "React", "OCR", "Data modelling"],
    story: {
      heading: "How it started",
      paragraphs: [
        "I worked the window at McDonald's, which means I watched the same information get printed and thrown away a few hundred times a shift.",
        "The questions I actually wanted answered were small and practical: which hours are worth being fast in, which items carry a rush, and what should we start cooking before the line gets long. Nobody tracks that, because the data leaves in a bag.",
        "So the idea was to stop the receipt on its way out: photograph it, read it, and keep the numbers. The long-term version is a model over hundreds of receipts that can say what's likely to sell in the next hour and which customers are likely to come back for it.",
      ],
    },
    explanation: [
      {
        heading: "The idea in more detail",
        paragraphs: [
          "The core object is a line item: an item name, a quantity, a price and a timestamp. Everything else — hourly revenue, items per hour, best seller per hour, forecasts — is a query over that table.",
          "The hard part is the input. Receipts are photographed at an angle, under bad light, on thermal paper that fades, so OCR is genuinely unreliable. That pushed the design toward confirming the parsed items instead of trusting them, and toward keeping the raw scan next to the parsed row so a mistake is fixable later.",
        ],
        bullets: [
          "Scan and parse the receipt into line items, letting the owner correct anything OCR got wrong.",
          "Aggregate by hour: revenue, item counts, average basket size, and the single best-selling item in each hour.",
          "Compare hours and days to find the shape of a shift rather than a single total.",
          "Project the rest of the day from the hours already recorded, with the uncertainty stated instead of hidden.",
        ],
      },
    ],
  },
  {
    id: "ledgerline-python",
    title: "Ledgerline for Python",
    year: "2025",
    kind: "Software",
    tagline: "The same receipt-to-data idea, rebuilt in Python so the analysis side could grow.",
    monogram: "PY",
    tone: "#2f5d50",
    summary: [
      "A Python version of Ledgerline, built to separate the parts that belong in a UI from the parts that belong in a data pipeline. The parsing and aggregation moved into Python functions that can be run on their own, on a folder of receipts, without opening an app.",
      "It was also the first time I had to keep two implementations of the same idea consistent with each other — which is a much better lesson in data modelling than any single version would have been.",
    ],
    tech: ["Python", "pandas", "OCR", "Data cleaning"],
  },
  {
    id: "helping-hands",
    title: "Helping Hands Lab",
    year: "2025",
    kind: "Coursework",
    tagline: "Hands-on lab work: building, testing and iterating on physical prototypes as a team.",
    monogram: "HH",
    tone: "#6b5a8e",
    cover: "images/helping-hands-1.webp",
    coverAlt:
      "Side view of an assembled prototype: white foam-core panels joined by black 3D-printed corner gussets on a thin wooden base, taped with blue painter's tape.",
    photos: [
      {
        src: "images/helping-hands-1.webp",
        alt: "Front view of the assembled prototype: two white foam-core panels meeting at a seam, black 3D-printed corner brackets on each side, and a thin plywood base rail, with blue painter's tape holding the panels while the adhesive sets.",
      },
      {
        src: "images/helping-hands-2.webp",
        alt: "Rear view of the same prototype: a tall cardboard back panel held against the frame by teal cord, with a black 3D-printed triangular brace supporting the base on a lab bench.",
      },
    ],
    summary: [
      "Lab work at Catholic University: turning a design prompt into a physical prototype, testing it, and being honest about where it fails. Most of what I learned here was process — how to split a build across a team, how to test something before it's finished, and how to document a result so somebody else can repeat it.",
      "It's the counterweight to the software projects: code tells you it's wrong immediately, a prototype usually doesn't.",
    ],
    tech: ["Prototyping", "Foam modeling", "Woodworking", "Team documentation"],
  },
  {
    id: "ai-substack",
    title: "AI Substack Notes work-flow",
    year: "2025",
    kind: "Software",
    tagline: "A small pipeline for turning rough notes into readable Substack drafts without losing the voice.",
    monogram: "AI",
    tone: "#3d5a80",
    summary: [
      "A work-flow, not an app: notes go in as fragments, and a set of prompts and steps turns them into a draft that still sounds like the person who wrote the notes. The interesting design constraint was resisting the urge to let the model write everything — the notes carry the argument, the model only does the tidying.",
      "Building it taught me more about prompt structure and failure modes than any single prompt ever did, mostly by watching it flatten good sentences into generic ones.",
    ],
    tech: ["LLM prompting", "Work-flow design", "Markdown"],
  },
];

# 🌐 INTELLIA: AI-Powered Interview Intelligence Platform

**INTELLIA** (formerly SV InterviewMate) is a fully autonomous, client-side, Generative AI-powered mock interview platform. It simulates realistic, adaptive technical interviews by dynamically extracting context from a candidate's resume, generating role-specific questions, providing real-time evaluation, and producing professional, recruiter-ready performance reports.

---

## 🎯 Core Research Novelty & Capabilities

For the purpose of academic or technical research, INTELLIA demonstrates several novel engineering implementations:

1. **Pure Client-Side Architecture (Serverless AI Integration):**
   Unlike traditional AI applications that rely on heavy Node.js or Python backend servers to process LLM requests, INTELLIA operates entirely in the browser using Vanilla ES6+ Modules. This drastically reduces infrastructure costs and latency.
2. **Local PDF Parsing for Privacy Preservation:**
   Using Mozilla's `pdf.js`, resumes are parsed and text is extracted locally within the browser. Zero candidate data is uploaded to a server before being sent to the LLM, showcasing a privacy-first AI application pattern.
3. **Adaptive Contextual Memory (Stateful Prompt Engineering):**
   The application maintains a continuous `sessionHistory` array that captures previous questions, candidate answers, and AI evaluations. This memory is injected into subsequent prompts, allowing the AI to ask dynamic follow-ups rather than static questions.
4. **Resilient LLM API Handling:**
   A custom exponential backoff wrapper (`executeWithRetry`) was built to natively handle API rate limits (e.g., HTTP 429 and 503 errors from the Google Gemini Free Tier) without breaking the user session.

---

## 🔄 End-to-End System Workflow

The following sequence diagram illustrates exactly how data flows securely from the user to the AI and back, demonstrating the complete lifecycle of a single interview session.

```mermaid
sequenceDiagram
    participant User
    participant Client as Browser (Client-Side)
    participant PDF as PDF.js (Local Parsing)
    participant LLM as Gemini AI (Cloud API)

    %% Phase 1: Setup
    rect rgb(30, 40, 30)
    note right of User: Phase 1: Configuration & Setup
    User->>Client: Uploads CV & Selects Role/Difficulty
    Client->>PDF: Parse PDF file locally
    PDF-->>Client: Returns Raw Extracted Text
    Client->>LLM: Prompt: Analyze CV & Extract Skills/Projects
    LLM-->>Client: Returns JSON Profile Data
    Client-->>User: Displays Pre-Interview Dashboard
    end

    %% Phase 2: Live Interview Loop
    rect rgb(30, 40, 50)
    note right of User: Phase 2: Live Adaptive Interview
    User->>Client: Clicks "Start Interview"
    loop Every Question
        Client->>LLM: Prompt: Generate Question (Using CV + History)
        LLM-->>Client: Returns Next Interview Question
        Client-->>User: Displays Question & Starts 60s Timer
        User->>Client: Submits Answer
        Client->>LLM: Prompt: Evaluate Answer (Context + Response)
        LLM-->>Client: Returns JSON: Score, Strengths, Weaknesses, Ideal Answer
        Client-->>User: Displays Real-time Feedback
        alt Score >= 8
            Client-->>User: Triggers Confetti & "Excellent" Toast
        end
    end
    end

    %% Phase 3: Final Report
    rect rgb(40, 30, 40)
    note right of User: Phase 3: Final Reporting
    User->>Client: Clicks "End Session"
    Client->>LLM: Prompt: Holistic Review (Passes full Session History)
    LLM-->>Client: Returns Paragraph-based Final Assessment
    Client-->>User: Displays Final Assessment Dashboard
    User->>Client: Clicks "Download PDF Report"
    Client->>Client: html2pdf.js captures hidden A4 print template
    Client-->>User: Downloads 'SV_InterviewMate_Report.pdf'
    end
```

---

## 🏗️ System Architecture Phases

### Phase 1: Configuration & Setup Engine
*   **Input Capture:** The user inputs Target Role, Company Type, Target Company, and Difficulty (Easy, Medium, Hard).
*   **CV Extraction:** The user uploads a PDF resume. The system uses `pdf.js` to extract raw text offline.
*   **Pre-Interview Analysis:** The Gemini API analyzes the extracted CV text to identify the candidate's top skills, projects, and strengths, rendering them into a glass-morphic UI dashboard.

### Phase 2: Live Adaptive Interview
*   **Question Generation:** Based on the CV analysis and setup parameters, the AI generates the first question.
*   **Time Pressure (Optional):** A strict 60-second countdown timer mimics real-world interview stress.
*   **Real-Time Answer Evaluation:** When the candidate submits an answer, the AI evaluates it instantly and returns a structured JSON payload containing the score, confidence level, strengths, and an ideal baseline answer.
*   **Gamification Mechanism:** If the evaluation score is $\ge$ 8, a micro-interaction sequence fires (a lightweight canvas-based confetti burst and a toast notification) to reinforce positive behavior.

### Phase 3: Holistic Reporting & Export
*   **Session Synthesis:** At the conclusion of the interview, the entire `sessionHistory` context is passed to the AI for a final review.
*   **Paragraph-Based Generation:** The AI generates a comprehensive, human-readable summary detailing overall performance, technical strengths, critical knowledge gaps, and an actionable improvement plan.
*   **PDF Generation (`html2pdf.js`):** A hidden, print-optimized white HTML template is dynamically populated. The engine momentarily displays this template, captures it as a high-quality A4 PDF, and hides it again without disrupting the dark-mode UI.

---

## 💻 Complete Technology Stack

INTELLIA was built from scratch without reliance on heavy frontend frameworks.

*   **Frontend Core:** HTML5, CSS3 (Vanilla), JavaScript (ES6+ Module Pattern).
*   **Styling & UI:** Custom CSS Variables (`:root`). Features a "Deep Black & Emerald Green" SaaS aesthetic, complex CSS Keyframe animations (orbital logo, breathing rings), and soft glassmorphism.
*   **AI Engine:** Google Gemini AI API (`@google/generative-ai` SDK) integrated directly via CDN.
*   **Document Parsing:** `pdf.js` (Mozilla) for completely local, offline PDF text extraction.
*   **Document Export:** `html2pdf.js` (combining `html2canvas` and `jsPDF`) for pixel-perfect A4 report generation.
*   **Micro-interactions:** `canvas-confetti` library.

---

## 🚀 Setup & Execution Instructions

Because INTELLIA utilizes modern ES6 JavaScript Modules (`type="module"`), it cannot be run by simply double-clicking the `index.html` file (due to strict browser CORS policies). It must be served over a local HTTP server.

1. **Open your Terminal.**
2. **Navigate to the project directory:**
   ```bash
   cd "/Users/peddivardhan/Documents/LLM PROJECT"
   ```
3. **Start the local server using Python:**
   ```bash
   python3 -m http.server 8080
   ```
4. **Open the platform in your browser:**
   Navigate to [http://localhost:8080](http://localhost:8080).

---

## 📝 Notes for Research Paper Preparation

When writing your research paper, consider structuring it around these pillars:
*   **Problem Statement:** The high cost and lack of personalization in traditional mock interviews.
*   **Proposed Solution:** A serverless, privacy-preserving AI architecture (INTELLIA).
*   **Methodology:** Detail the Prompt Engineering techniques used (JSON structured outputs, adaptive context injection) and the local PDF extraction method. Use the Sequence Diagram above to illustrate the data flow.
*   **Results/Impact:** How immediate AI feedback and gamification (confetti) improve candidate readiness. Focus on the low latency and zero-server-cost benefits of the architecture.

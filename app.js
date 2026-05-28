import { GoogleGenerativeAI } from "@google/generative-ai";

document.addEventListener('DOMContentLoaded', () => {
    // ---- DOM Elements ----

    // Screens
    const setupScreen = document.getElementById('setup-screen');
    const interviewScreen = document.getElementById('interview-screen');
    const reportScreen = document.getElementById('report-screen');
    const summaryScreen = document.getElementById('summary-screen');

    // Setup Elements
    const roleInput = document.getElementById('role-input');
    const customRoleInput = document.getElementById('custom-role-input');
    const companyTypeInput = document.getElementById('company-type-input');
    const companyInput = document.getElementById('company-input');
    const cvUpload = document.getElementById('cv-upload');
    const startInterviewBtn = document.getElementById('start-interview-btn');
    const diffRadios = document.querySelectorAll('input[name="difficulty"]');

    // Validation & Summary Elements
    const roleError = document.getElementById('role-error');
    const companyTypeError = document.getElementById('company-type-error');
    const cvError = document.getElementById('cv-error');
    const summaryRole = document.getElementById('summary-role');
    const summaryCompanyType = document.getElementById('summary-company-type');
    const summaryCompanyName = document.getElementById('summary-company-name');
    const summaryDifficulty = document.getElementById('summary-difficulty');
    const backToSetupBtn = document.getElementById('back-to-setup-btn');
    const confirmSummaryBtn = document.getElementById('confirm-summary-btn');

    // Edit & CV Insights Elements
    const editBtns = document.querySelectorAll('.edit-btn');
    const cvInsightsSection = document.getElementById('cv-insights-section');
    const insightSkills = document.getElementById('insight-skills');
    const insightProjects = document.getElementById('insight-projects');
    const insightStrengths = document.getElementById('insight-strengths');

    // Modal Elements
    const permissionModal = document.getElementById('permission-modal');
    const permissionText = document.getElementById('permission-text');
    const permissionYesBtn = document.getElementById('permission-yes-btn');
    const permissionNoBtn = document.getElementById('permission-no-btn');

    // Interview Elements
    const displayDomain = document.getElementById('display-domain');
    const displayDifficulty = document.getElementById('display-difficulty');
    const displayQuestionCount = document.getElementById('display-question-count');
    const currentQuestionEl = document.getElementById('current-question');
    const answerInput = document.getElementById('answer-input');
    const submitAnswerBtn = document.getElementById('submit-answer-btn');

    // Feedback Elements
    const feedbackSection = document.getElementById('feedback-section');
    const feedbackScore = document.getElementById('feedback-score');
    const feedbackStrengths = document.getElementById('feedback-strengths');
    const feedbackImprovements = document.getElementById('feedback-improvements');
    const feedbackIdeal = document.getElementById('feedback-ideal');

    // Navigation inside Interview
    const nextQuestionBtn = document.getElementById('next-question-btn');
    const endInterviewBtn = document.getElementById('end-interview-btn');

    // Report Elements
    const finalAverageScore = document.getElementById('final-average-score');
    const finalSummary = document.getElementById('final-summary');
    const finalWeaknesses = document.getElementById('final-weaknesses');
    const finalSuggestions = document.getElementById('final-suggestions');
    const restartBtn = document.getElementById('restart-btn');

    // New UX Elements
    const timedModeToggle = document.getElementById('timed-mode-toggle');
    const timerDisplay = document.getElementById('timer-display');
    const timeLeftSpan = document.getElementById('time-left');
    const feedbackConfidence = document.getElementById('feedback-confidence');
    const customFollowupInput = document.getElementById('custom-followup-input');
    const customFollowupBtn = document.getElementById('custom-followup-btn');
    const downloadReportBtn = document.getElementById('download-report-btn');

    // ---- State ----
    let timerInterval = null;
    let isTimedMode = false;
    let customFollowupTopic = null;
    let currentRole = '';
    let currentCompany = { type: '', name: '' };
    let currentDifficulty = 'Easy';
    let questionNumber = 1;
    let genAI = null;
    let generativeModel = null;
    let extractedCvText = '';
    let candidateProfile = null;

    // IMPORTANT: Insert your Gemini API Key here for local testing.
    // In a production application, this would absolutely be hidden securely on a backend server.
    const API_KEY = "AIzaSyDR8xp8UFcj5-0kHQLJCcVDiNnnsQ7c0K4";

    let currentQuestionText = '';
    let sessionHistory = []; // { q: string, a: string, eval: object }

    // ---- Setup Logic ----

    function checkSetupValidity() {
        if (roleInput.value) roleError.classList.add('hidden');
        if (companyTypeInput.value) companyTypeError.classList.add('hidden');
        if (cvUpload.files.length > 0) cvError.classList.add('hidden');
    }

    roleInput.addEventListener('change', (e) => {
        if (e.target.value === 'Other') {
            customRoleInput.classList.remove('hidden');
        } else {
            customRoleInput.classList.add('hidden');
        }
        checkSetupValidity();
    });
    companyTypeInput.addEventListener('change', checkSetupValidity);
    companyInput.addEventListener('change', checkSetupValidity);
    cvUpload.addEventListener('change', (e) => {
        checkSetupValidity();
        const filenameSpan = document.getElementById('cv-filename');
        if (cvUpload.files.length > 0) {
            filenameSpan.innerText = `(${cvUpload.files[0].name})`;
        } else {
            filenameSpan.innerText = '';
        }
    });

    // Modal Logic
    function askPermission(message) {
        return new Promise((resolve) => {
            permissionText.innerText = message;
            permissionModal.classList.remove('hidden');

            const handleYes = () => { cleanup(); resolve(true); };
            const handleNo = () => { cleanup(); resolve(false); };

            function cleanup() {
                permissionYesBtn.removeEventListener('click', handleYes);
                permissionNoBtn.removeEventListener('click', handleNo);
                permissionModal.classList.add('hidden');
            }

            permissionYesBtn.addEventListener('click', handleYes);
            permissionNoBtn.addEventListener('click', handleNo);
        });
    }

    // PDF Extraction
    async function extractTextFromPDF(file) {
        try {
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            let fullText = '';

            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                const pageText = textContent.items.map(item => item.str).join(' ');
                fullText += pageText + '\\n\\n';
            }

            return fullText.trim();
        } catch (error) {
            console.error("PDF Extraction Error:", error);
            throw new Error("Failed to read the uploaded PDF file. Make sure it is a valid PDF.");
        }
    }

    // AI CV Analysis
    async function analyzeCVWithAI(cvText) {
        const prompt = `Extract structured data from the following CV.
Return ONLY valid JSON in the exact format specified below.

{
  "candidate_summary": "",
  "skills": [],
  "projects": [
    {
      "name": "",
      "description": "",
      "technologies": [],
      "key_challenges": [],
      "impact": ""
    }
  ],
  "experience": [
    {
      "role": "",
      "company": "",
      "responsibilities": []
    }
  ],
  "education": [],
  "strength_areas": [],
  "weak_areas": [],
  "question_focus_areas": []
}

Rules:
- Focus on real data from CV
- Prioritize projects and skills
- Infer weak areas if needed
- Keep it concise and structured

CV TEXT:
${cvText}`;

        let attempts = 0;
        let lastError = null;

        while (attempts < 2) {
            try {
                const result = await executeWithRetry(() => generativeModel.generateContent(prompt), 2);
                const response = await result.response;
                let rawText = response.text().trim();

                if (rawText.startsWith('\`\`\`json')) { rawText = rawText.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim(); }
                if (rawText.startsWith('\`\`\`')) { rawText = rawText.replace(/\`\`\`/g, '').trim(); }

                const data = JSON.parse(rawText);
                return data;
            } catch (e) {
                console.warn("CV Evaluation parsing failed on attempt " + (attempts + 1), e);
                lastError = e;
                attempts++;
            }
        }

        throw new Error("Failed to parse CV cleanly. AI returned invalid format.");
    }

    function parseApiError(e) {
        // STEP 1: Log complete API response and error in console
        console.error("----- FULL API ERROR -----");
        console.error("Error Object:", e);
        console.error("Message:", e.message);
        console.error("Status:", e.status);
        console.error("Details:", e.details);
        console.error("--------------------------");

        const msg = (e.message || "").toLowerCase();

        // STEP 2 & 7: Improve Error Handling mapping
        if (e.status === 401 || msg.includes("api key") || msg.includes("unauthorized")) {
            return "Invalid API key. Please check your configuration.";
        } else if (e.status === 404 || msg.includes("not found")) {
            return "Model not found. The model version might be incorrect.";
        } else if (e.status === 429 || msg.includes("quota")) {
            return "Quota exceeded. Please check your Gemini limits.";
        } else if (e.status === 503 || msg.includes("demand") || msg.includes("503")) {
            return "Google's AI servers are currently experiencing massive global demand (503 Error). Please wait a few seconds and try again.";
        } else if (!navigator.onLine || msg.includes("fetch")) {
            return "Check internet connection.";
        }
        return "AI service temporarily unavailable. Please try again.";
    }

    // STEP 8: Retry mechanism logic
    async function executeWithRetry(apiCall, maxRetries = 2) {
        let lastError;
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                if (attempt > 0) {
                    console.warn(`API call failed (503). Retrying... (Attempt ${attempt + 1})`);
                    await new Promise(r => setTimeout(r, 2000)); // wait 2s before retry
                }
                return await apiCall();
            } catch (e) {
                lastError = e;
                const msg = (e.message || "").toLowerCase();
                // Do not retry hard auth/quota limits
                if (msg.includes('429') || msg.includes('quota') || msg.includes('api key') || msg.includes('401')) {
                    throw e;
                }
            }
        }
        throw lastError;
    }

    // STEP 6: Add connection test
    async function testAndInitAI() {
        genAI = new GoogleGenerativeAI(API_KEY);
        try {
            // STEP 2: Use correct model string natively without apiVersion overrides
            generativeModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

            // Perform basic test call to verify natively with anti-503 retry
            await executeWithRetry(() => generativeModel.generateContent("Hello"), 2);
            return { success: true };

        } catch (e) {
            console.error(e);
            let userMsg = e.message;
            if (userMsg.includes('429') || userMsg.includes('quota')) {
                userMsg = "You are sending requests too quickly! The Google Free Tier allows limit requests per minute. Please wait 60 seconds and click Start again.";
            } else if (userMsg.includes('503') || userMsg.includes('demand')) {
                userMsg = "Google's AI servers are currently experiencing massive global demand (503 Error). The app automatically retried but servers are full. Please wait a few minutes and try again.";
            } else {
                userMsg = "Gemini setup failed. Check API key or model. Details: " + e.message;
            }
            return { success: false, errorMessage: userMsg };
        }
    }

    startInterviewBtn.addEventListener('click', () => {
        let isValid = true;

        currentRole = roleInput.value === 'Other' ? customRoleInput.value.trim() : roleInput.value;
        if (!currentRole) {
            roleError.classList.remove('hidden');
            isValid = false;
        }

        const compType = companyTypeInput.value;
        if (!compType) {
            companyTypeError.classList.remove('hidden');
            isValid = false;
        }

        if (cvUpload.files.length === 0) {
            cvError.classList.remove('hidden');
            isValid = false;
        }

        if (!isValid) return;

        currentCompany = { type: compType, name: companyInput.value || "General" };

        const selectedDiff = Array.from(diffRadios).find(r => r.checked);
        if (selectedDiff) currentDifficulty = selectedDiff.value;

        summaryRole.innerText = currentRole;
        summaryCompanyType.innerText = currentCompany.type;
        summaryCompanyName.innerText = currentCompany.name;
        summaryDifficulty.innerText = currentDifficulty;

        switchScreen(setupScreen, summaryScreen);
    });

    backToSetupBtn.addEventListener('click', () => {
        switchScreen(summaryScreen, setupScreen);
    });

    editBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            switchScreen(summaryScreen, setupScreen);
            const targetId = btn.getAttribute('data-target');
            if (targetId) {
                const targetEl = document.getElementById(targetId);
                if (targetEl) targetEl.focus();
            }
        });
    });

    confirmSummaryBtn.addEventListener('click', async () => {
        if (!API_KEY) {
            alert('Developer Note: Please insert your Gemini API Key in app.js (line 50) to run the AI features locally.');
            return;
        }

        // PERMISSION 1: CV Analysis
        const proceedAnalysis = await askPermission("Do you want me to analyze your CV?");
        if (!proceedAnalysis) return;

        const originalBtnText = confirmSummaryBtn.innerHTML;
        confirmSummaryBtn.innerHTML = `<span>Analyzing CV...</span> <svg class="pulse" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle></svg>`;
        confirmSummaryBtn.disabled = true;

        try {
            // 1. Extract PDF Text
            extractedCvText = await extractTextFromPDF(cvUpload.files[0]);

            if (extractedCvText.length < 50) {
                throw new Error("The uploaded CV seems to be empty or unreadable. Please check the PDF.");
            }

            // Test and init AI
            const testResult = await testAndInitAI();
            if (!testResult.success) {
                throw new Error(testResult.errorMessage || "Unable to connect to AI service.");
            }

            // 2. AI Analysis Call
            candidateProfile = await analyzeCVWithAI(extractedCvText);

            // Show Insights
            cvInsightsSection.classList.remove('hidden');
            insightSkills.innerHTML = (candidateProfile.skills || []).slice(0, 5).map(s => `<span class="badge" style="background: rgba(255,255,255,0.1); border: 1px solid var(--card-border); padding: 0.2rem 0.6rem; font-size: 0.85rem;">${s}</span>`).join('');
            insightProjects.innerHTML = (candidateProfile.projects || []).slice(0, 2).map(p => `<li style="margin-bottom: 0.25rem;"><strong>${p.name}:</strong> ${p.description.substring(0, 60)}...</li>`).join('');
            insightStrengths.innerText = (candidateProfile.strengths || []).slice(0, 2).join(' • ');

        } catch (error) {
            alert(error.message);
            confirmSummaryBtn.innerHTML = originalBtnText;
            confirmSummaryBtn.disabled = false;
            return;
        }

        confirmSummaryBtn.innerHTML = originalBtnText;
        confirmSummaryBtn.disabled = false;

        // PERMISSION 2: Start Interview
        const proceedStart = await askPermission("Do you want to start the interview?");
        if (!proceedStart) return;

        // Update Interview Header
        displayDomain.innerText = currentRole + " @ " + (currentCompany.name !== "General" ? currentCompany.name : currentCompany.type);
        displayDifficulty.innerText = currentDifficulty;

        isTimedMode = timedModeToggle.checked;
        switchScreen(summaryScreen, interviewScreen);

        await loadNextQuestionFromAI();
    });

    answerInput.addEventListener('input', (e) => {
        submitAnswerBtn.disabled = e.target.value.trim().length === 0;
    });

    // ---- Interview Flow Logic ----

    submitAnswerBtn.addEventListener('click', async (e) => {
        const answer = answerInput.value.trim();
        if (!answer && e && e.isTrusted) return; // Allow empty if forced by timer

        if (timerInterval) clearInterval(timerInterval);
        timerDisplay.classList.add('hidden');

        if (answer.length < 15) {
            const proceedShort = await askPermission("Your answer is very short. Are you sure you want to submit?");
            if (!proceedShort) return;
        }

        const proceed = await askPermission("Do you want me to evaluate your answer?");
        if (!proceed) return;

        // Visual feedback for submitting
        submitAnswerBtn.disabled = true;
        submitAnswerBtn.innerHTML = `<span>Evaluating...</span> <svg class="pulse" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle></svg>`;
        answerInput.disabled = true;

        await evaluateAnswerWithAI(answer);
    });

    nextQuestionBtn.addEventListener('click', async () => {
        questionNumber++;
        customFollowupTopic = null;
        customFollowupInput.value = '';
        await loadNextQuestionFromAI();
    });

    customFollowupBtn.addEventListener('click', async () => {
        const customReq = customFollowupInput.value.trim();
        if (!customReq) return;
        customFollowupTopic = customReq;
        questionNumber++;
        await loadNextQuestionFromAI();
    });

    downloadReportBtn.addEventListener('click', () => {
        const element = document.getElementById('report-template');

        // Show template temporarily for capturing
        element.style.display = 'block';

        const opt = {
            margin: 10,
            filename: 'SV_InterviewMate_Report.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        html2pdf().set(opt).from(element).save().then(() => {
            // Hide template again
            element.style.display = 'none';
        });
    });

    endInterviewBtn.addEventListener('click', async () => {
        const proceed = await askPermission("Do you want your final interview report?");
        if (!proceed) return;

        switchScreen(interviewScreen, reportScreen);
        await generateFinalReport();
    });

    restartBtn.addEventListener('click', () => {
        // Reset state
        questionNumber = 1;
        sessionHistory = [];
        customFollowupTopic = null;
        if (timerInterval) clearInterval(timerInterval);
        roleInput.value = '';
        customRoleInput.value = '';
        customRoleInput.classList.add('hidden');
        companyTypeInput.value = '';
        companyInput.value = '';
        cvUpload.value = '';
        extractedCvText = '';
        candidateProfile = null;
        startInterviewBtn.disabled = true;
        diffRadios[0].checked = true; // resets to easy
        switchScreen(reportScreen, setupScreen);
    });

    // ---- Helper Functions ----

    function switchScreen(hideElement, showElement) {
        hideElement.classList.remove('active');
        hideElement.classList.add('hidden');

        showElement.classList.remove('hidden');
        showElement.classList.add('active');
    }

    async function loadNextQuestionFromAI() {
        // If it's not the first question, the user clicked "Ask Next Question"
        if (questionNumber > 1) {
            const proceed = await askPermission("Do you want the next interview question?");
            if (!proceed) return;
        }

        feedbackSection.classList.add('hidden');
        answerInput.value = '';
        answerInput.disabled = true;
        submitAnswerBtn.disabled = true;
        submitAnswerBtn.innerHTML = `<span>Submit Answer</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`;

        currentQuestionEl.innerText = "Generating Question...";

        let isFollowUp = false;
        let followUpContext = '';
        let modifier = `Difficulty level is ${currentDifficulty}.`;

        if (customFollowupTopic) {
            isFollowUp = true;
            followUpContext = `\\n[CUSTOM FOLLOW-UP REQUEST]\\nThe candidate specifically requested a follow-up on this topic/aspect: "${customFollowupTopic}"\\nEnsure your next question perfectly aligns with this request.`;
            modifier = "Address the candidate's custom follow-up request.";
        } else if (sessionHistory.length > 0) {
            const lastEntry = sessionHistory[sessionHistory.length - 1];
            if (!lastEntry.isFollowUp && (lastEntry.score >= 8 || lastEntry.score <= 4)) {
                isFollowUp = true;
                followUpContext = `\\n[FOLLOW-UP CONTEXT]\\nPrevious Question: ${lastEntry.q}\\nCandidate Answer: ${lastEntry.a}\\nScore: ${lastEntry.score}/10`;

                if (lastEntry.score >= 8) {
                    modifier = "Candidate did well previously. Ask a DEEPER, more advanced follow-up question directly related to the previous question.";
                } else {
                    modifier = "Candidate struggled previously. Ask a SIMPLER follow-up or clarification question directly related to the previous question.";
                }
            } else {
                modifier = `Candidate is doing okay. Ask a new question at the ${currentDifficulty} level.`;
            }
        }

        // Determine Type
        let isCvQuestion = Math.random() < 0.6;
        let questionType = isCvQuestion ? "CV-based (projects, skills, experience)" : "General role-based (fundamentals, problem solving)";

        if (isFollowUp) {
            questionType = "Follow-up Question (Same context as previous)";
            isCvQuestion = sessionHistory[sessionHistory.length - 1].type === "cv";
        }

        currentQuestionEl.dataset.type = isCvQuestion ? "cv" : "general";
        currentQuestionEl.dataset.followup = isFollowUp ? "true" : "false";

        // Update UI Label
        displayQuestionCount.innerText = questionNumber;

        const senderEl = document.querySelector('.message-sender');
        if (senderEl) {
            senderEl.innerText = isFollowUp ? "Interviewer (Follow-up Question)" : "Interviewer";
            senderEl.style.color = isFollowUp ? "var(--warning-color)" : "var(--text-secondary)";
        }

        let historyContext = sessionHistory.map((s, i) => `Q${i + 1} (${s.type}${s.isFollowUp ? " - FollowUp" : ""}): ${s.q}\\n\\nA${i + 1}: ${s.a}\\nScore: ${s.eval.score}`).join('\\n\\n');

        const systemPrompt = `You are an expert technical interviewer hiring a ${currentRole}.
Company Context: Target Company: ${currentCompany.name}, Company Type: ${currentCompany.type}.

Candidate Profile Context:
${JSON.stringify(candidateProfile, null, 2)}

${historyContext ? `Previous Q&A History:\\n${historyContext}\\n\\n` : ''}${followUpContext}

TASK:
Generate exactly ONE natural, human-like interview question.
Type required: ${questionType}
${modifier}

Rules:
- Do NOT repeat questions from history.
- Do NOT include greetings, numbering, or answers.
- Just return the question text directly.`;

        try {
            const result = await executeWithRetry(() => generativeModel.generateContent(systemPrompt), 2);
            const response = await result.response;
            currentQuestionText = response.text().trim();
            currentQuestionEl.innerText = currentQuestionText;

            // Animation
            currentQuestionEl.parentElement.parentElement.classList.remove('fade-in-up');
            void currentQuestionEl.offsetWidth;
            currentQuestionEl.parentElement.parentElement.classList.add('fade-in-up');

            currentQuestionEl.parentElement.parentElement.scrollIntoView({ behavior: 'smooth', block: 'center' });

            answerInput.disabled = false;
            answerInput.focus();

            if (isTimedMode) {
                timerDisplay.classList.remove('hidden');
                let timeLeft = 60;
                timeLeftSpan.innerText = timeLeft;
                if (timerInterval) clearInterval(timerInterval);
                timerInterval = setInterval(() => {
                    timeLeft--;
                    timeLeftSpan.innerText = timeLeft;
                    if (timeLeft <= 0) {
                        clearInterval(timerInterval);
                        if (!answerInput.value.trim()) { answerInput.value = "Candidate ran out of time."; }
                        submitAnswerBtn.click();
                    }
                }, 1000);
            }
        } catch (e) {
            console.error("Error fetching question:", e);
            currentQuestionEl.innerText = parseApiError(e);
            submitAnswerBtn.disabled = true;
            answerInput.disabled = true;
        }
    }

    async function evaluateAnswerWithAI(candidateAnswer) {
        const buildPrompt = (strict = false) => `Evaluate the candidate's answer for the ${currentRole} role. Target Company: ${currentCompany.name}, Company Type: ${currentCompany.type}. Return ONLY valid JSON.
        
        Candidate CV Summary: ${candidateProfile.candidate_summary || 'Not provided'}
        Question: ${currentQuestionText}
        Candidate's Answer: ${candidateAnswer}
        
        REQUIRED OUTPUT FORMAT:
        {
          "score": <number 0-10>,
          "strengths": ["point1", "point2"],
          "weaknesses": ["point1", "point2"],
          "improvements": ["point1", "point2"],
          "ideal_answer": "string explanation"
        }
        
        STRICT RULES:
        - Reward clarity and correctness.
        - Penalize vague answers.
        - Consider candidate's experience level from CV.
        - No markdown
        - Must be valid JSON${strict ? '\\n\\nWARNING: PREVIOUS PARSING FAILED. YOU MUST OUTPUT RAW JSON ONLY WITHOUT ANY TEXT.' : ''}`;

        let evaluation = null;
        let attempts = 0;
        let lastError = null;

        while (attempts < 2) {
            try {
                const evalPrompt = buildPrompt(attempts > 0);
                const result = await executeWithRetry(() => generativeModel.generateContent(evalPrompt), 2);
                const response = await result.response;

                let rawText = response.text().trim();

                if (rawText.startsWith('\`\`\`json')) { rawText = rawText.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim(); }
                if (rawText.startsWith('\`\`\`')) { rawText = rawText.replace(/\`\`\`/g, '').trim(); }

                evaluation = JSON.parse(rawText);
                break;
            } catch (e) {
                console.warn("Evaluation parsing failed on attempt " + (attempts + 1), e);
                lastError = e;
                attempts++;
            }
        }

        if (!evaluation) {
            alert(lastError ? parseApiError(lastError) : "AI service temporarily unavailable. Please try again.");
            submitAnswerBtn.disabled = false;
            submitAnswerBtn.innerHTML = `<span>Submit Answer</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`;
            answerInput.disabled = false;
            return;
        }

        const formatPoints = (arr) => Array.isArray(arr) ? arr.map(i => '• ' + i).join('\\n') : arr;

        feedbackScore.innerText = evaluation.score;
        feedbackScore.style.color = evaluation.score >= 8 ? "var(--success-color)" : (evaluation.score >= 5 ? "var(--warning-color)" : "var(--danger-color)");

        let confidence = "Medium";
        if (evaluation.score >= 8) { confidence = "High"; feedbackConfidence.style.color = "var(--success-color)"; }
        else if (evaluation.score <= 4) { confidence = "Low"; feedbackConfidence.style.color = "var(--danger-color)"; }
        else { feedbackConfidence.style.color = "var(--warning-color)"; }
        feedbackConfidence.innerText = confidence;

        feedbackStrengths.innerText = formatPoints(evaluation.strengths);

        let combinedImprovements = "Weaknesses:\\n" + formatPoints(evaluation.weaknesses) + "\\n\\nImprovements:\\n" + formatPoints(evaluation.improvements);
        feedbackImprovements.innerText = combinedImprovements;

        feedbackIdeal.innerText = evaluation.ideal_answer;

        // Save state tracking
        sessionHistory.push({
            q: currentQuestionText,
            a: candidateAnswer,
            score: evaluation.score,
            eval: evaluation,
            type: currentQuestionEl.dataset.type || "general",
            isFollowUp: currentQuestionEl.dataset.followup === "true"
        });

        feedbackSection.classList.remove('hidden');
        setTimeout(() => feedbackSection.scrollIntoView({ behavior: 'smooth' }), 100);

        if (evaluation.score >= 6) {
            // Trigger lightweight confetti (Apple style colors)
            if (typeof confetti === 'function') {
                confetti({
                    particleCount: 80,
                    spread: 60,
                    origin: { y: 0.6 },
                    colors: ['#0071e3', '#34c759', '#ffcc00']
                });
            }

            const excellentToast = document.getElementById('excellent-toast');
            if (excellentToast) {
                excellentToast.classList.remove('hidden');
                excellentToast.classList.add('fade-in-up');
                setTimeout(() => {
                    excellentToast.classList.add('hidden');
                    excellentToast.classList.remove('fade-in-up');
                }, 2500);
            }
        }
    }

    async function generateFinalReport() {
        if (sessionHistory.length === 0) {
            finalSummary.innerText = "No questions were answered.";
            return;
        }

        const avgScore = (sessionHistory.reduce((acc, curr) => acc + curr.score, 0) / sessionHistory.length).toFixed(1);
        finalAverageScore.innerText = avgScore;
        finalAverageScore.style.color = avgScore >= 8 ? "var(--success-color)" : (avgScore >= 5 ? "var(--warning-color)" : "var(--danger-color)");

        const cvCount = sessionHistory.filter(s => s.type === 'cv').length;
        const generalCount = sessionHistory.filter(s => s.type === 'general').length;
        document.getElementById('stat-total').innerText = `Total Questions: ${sessionHistory.length}`;
        document.getElementById('stat-breakdown').innerText = `CV: ${cvCount} | General: ${generalCount}`;

        finalSummary.innerText = "Generating comprehensive feedback...";

        const reportContext = sessionHistory.map((s, i) => `Q${i + 1} (${s.type}): ${s.q}\\nScore: ${s.score}/10\\nWeaknesses: ${s.eval.weaknesses}`).join('\\n\\n');

        const reportPrompt = `Review this candidate's interview session for ${currentRole}. Target Company: ${currentCompany.name}, Company Type: ${currentCompany.type}.
        
Candidate Profile:
${JSON.stringify(candidateProfile, null, 2)}

Session Context:
${reportContext}
        
Provide a JSON response ONLY with this format. Write in simple, human-like language (not robotic) in paragraph format. Do NOT use bullet points or arrays.
{
  "summary": "<4-6 lines explaining overall candidate performance, understanding, clarity, and practical knowledge>",
  "strengths": "<3-4 lines explaining what the candidate did well>",
  "weak_areas": "<4-5 lines explaining weak areas clearly, mentioning missing depth, lack of examples, etc.>",
  "missed_topics": "<2-3 lines mentioning important missed concepts>",
  "improvement_plan": "<4-5 lines with actionable advice>",
  "final_evaluation": "<2-3 lines short conclusion on overall readiness for real interviews>"
}`;

        try {
            const result = await executeWithRetry(() => generativeModel.generateContent(reportPrompt), 2);
            const response = await result.response;
            let rawText = response.text().trim();
            if (rawText.startsWith('\`\`\`json')) { rawText = rawText.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim(); }
            if (rawText.startsWith('\`\`\`')) { rawText = rawText.replace(/\`\`\`/g, '').trim(); }

            const report = JSON.parse(rawText);

            // Populate UI report (keep it somewhat usable)
            finalSummary.innerText = report.summary;
            finalSuggestions.innerText = report.improvement_plan;
            finalWeaknesses.innerHTML = `<li>${report.weak_areas}</li><li>${report.missed_topics}</li>`;

            // Populate the hidden Print Template
            document.getElementById('print-score').innerText = avgScore;
            document.getElementById('print-summary').innerText = report.summary;
            document.getElementById('print-strengths').innerText = report.strengths;
            document.getElementById('print-improvements').innerText = report.weak_areas;
            document.getElementById('print-gaps').innerText = report.missed_topics;
            document.getElementById('print-suggestions').innerText = report.improvement_plan;
            document.getElementById('print-evaluation').innerText = report.final_evaluation;

        } catch (e) {
            console.error(e);
            finalSummary.innerText = "Failed to generate comprehensive summary. You completed " + sessionHistory.length + " questions.";
        }
    }

});

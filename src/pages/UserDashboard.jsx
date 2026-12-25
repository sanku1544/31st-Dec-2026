import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { addAnswer } from "../services/jsonbin";
import AmbientBackground from "../components/AmbientBackground";
import EmojiBurst from "../components/EmojiBurst";

const OPINION_VIBES = [
  { id: "happy", label: "Happy", emoji: "🥰" },
  { id: "sad", label: "Sad", emoji: "😊" },
  { id: "unexpected", label: "Unexpected", emoji: "🥹" },
  { id: "shy", label: "Shy", emoji: "🫣" },
  { id: "thinking", label: "Thinking", emoji: "🤔" },
];

const MOOD_MESSAGES = {
  yes: { emoji: "🥰", text: "You just made my whole year brighter! 💖" },
  no: { emoji: "🥺", text: "Thank you for being honest with me, always." },
  friends: { emoji: "🤝", text: "A real friendship means a lot to me too 🌼" },
  more: { emoji: "😏", text: "Ooh… now my heart is definitely racing! 💕" },
  opinion: { emoji: "💭", text: "Every word from your heart matters to me ✨" },
};

const MODAL_ACCENTS = {
  yes: "linear-gradient(90deg, #ff4f8b, #ff9eb5, #ffd166)",
  no: "linear-gradient(90deg, #8b7ce8, #b392ec, #93c5fd)",
  friends: "linear-gradient(90deg, #ff9966, #ff7e79, #fcd34d)",
  more: "linear-gradient(90deg, #e83d84, #a855f7, #f472b6)",
  opinion: "linear-gradient(90deg, #7c3aed, #ec4899, #60a5fa)",
};

const MODAL_BADGE_STYLES = {
  yes: "choice-badge choice-yes",
  no: "choice-badge choice-no",
  friends: "choice-badge choice-friends",
  more: "choice-badge choice-more",
  opinion: "choice-badge choice-opinion",
};

const BURST_PALETTES = {
  yes: ["😊", "🥰", "💖", "🎉", "✨", "💘", "🌹"],
  no: ["🥺", "💭", "💜", "☁️", "🫂"],
  friends: ["🤝", "😊", "🌼", "✨", "💛"],
  more: ["😏", "💕", "✨", "🦋", "💖", "💫"],
  opinion: ["💭", "🌸", "✍️", "✨", "🦋", "💜"],
};

const createResponseId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const fireYesConfetti = () => {
  confetti({
    particleCount: 110,
    spread: 78,
    origin: { y: 0.62 },
    colors: ["#ff4f8b", "#ff85b3", "#ffd166", "#ffffff", "#c084fc"],
  });
  setTimeout(() => {
    confetti({
      particleCount: 55,
      angle: 60,
      spread: 55,
      origin: { x: 0.08, y: 0.65 },
      colors: ["#ff4f8b", "#ff9eb5", "#ffd166"],
    });
    confetti({
      particleCount: 55,
      angle: 120,
      spread: 55,
      origin: { x: 0.92, y: 0.65 },
      colors: ["#ff4f8b", "#c084fc", "#ffd166"],
    });
  }, 240);
};

const fireSparkleConfetti = () => {
  confetti({
    particleCount: 65,
    spread: 68,
    origin: { y: 0.65 },
    colors: ["#e83d84", "#a855f7", "#f9a8d4", "#ffffff"],
  });
};

const makeEmojiBurst = (mood, count = 14) => {
  const palette = BURST_PALETTES[mood] || BURST_PALETTES.yes;
  const seedBase = Date.now();
  return Array.from({ length: count }).map((_, i) => {
    const startX = 18 + Math.random() * 64;
    const spread = (Math.random() - 0.5) * 28;
    return {
      id: `${seedBase}-${i}`,
      emoji: palette[i % palette.length],
      startX,
      startY: 58 + Math.random() * 18,
      endX: Math.min(94, Math.max(6, startX + spread)),
      endY: 10 + Math.random() * 34,
      scale: 0.95 + Math.random() * 0.55,
      fontSize: 1.45 + Math.random() * 0.95,
      rotateStart: (Math.random() - 0.5) * 35,
      rotateEnd: (Math.random() - 0.5) * 65,
      duration: 1.25 + Math.random() * 0.55,
      delay: Math.random() * 0.22,
    };
  });
};

export default function UserDashboard({ onLogout }) {
  const [mood, setMood] = useState("default");
  const [savedMap, setSavedMap] = useState({});
  const [modalOpen, setModalOpen] = useState(false);
  const [currentQ, setCurrentQ] = useState(null);
  const [inputText, setInputText] = useState("");
  const [senderName, setSenderName] = useState("");
  const [selectedVibe, setSelectedVibe] = useState(OPINION_VIBES[0]);
  const [formError, setFormError] = useState("");
  const [nameError, setNameError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savingDirectId, setSavingDirectId] = useState(null);
  const [bursts, setBursts] = useState([]);
  const [toast, setToast] = useState(null);

  const navigate = useNavigate();
  const textareaRef = useRef(null);
  const nameInputRef = useRef(null);
  const toastTimerRef = useRef(null);
  const burstTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
    };
  }, []);

  const showToast = useCallback((emoji, message, isError = false) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ emoji, message, isError });
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  const triggerBurst = useCallback((targetMood, count = 14) => {
    const newBurst = makeEmojiBurst(targetMood, count);
    setBursts(newBurst);
    if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
    burstTimerRef.current = setTimeout(() => setBursts([]), 2200);
  }, []);

  const openModal = (config) => {
    // Enforce mutual exclusion between Q1 and Q2
    if (config.id === "q1" && (savedMap.q1 || savedMap.q2)) return;
    if (config.id === "q2" && (savedMap.q1 || savedMap.q2)) return;

    setMood(config.mood);
    triggerBurst(config.mood, config.burstCount || 14);

    if (config.confetti === "yes") {
      fireYesConfetti();
    } else if (config.confetti === "sparkle") {
      fireSparkleConfetti();
    }

    setCurrentQ(config);
    setInputText(
      savedMap[config.id]?.choice === config.choice || config.id === "q3"
        ? savedMap[config.id]?.response || ""
        : "",
    );
    if (config.id === "q3") {
      setSelectedVibe(OPINION_VIBES[0]);
      setSenderName(savedMap.q3?.senderName || "");
    } else {
      setSenderName("");
    }
    setFormError("");
    setNameError("");
    setShakeKey(0);
    setModalOpen(true);
  };

  const saveDirectResponse = async (config) => {
    if (savingDirectId) return;
    // Enforce mutual exclusion between Q1 and Q2
    if (config.id === "q1" && (savedMap.q1 || savedMap.q2)) return;
    if (config.id === "q2" && (savedMap.q1 || savedMap.q2)) return;

    setMood(config.mood);
    triggerBurst(config.mood, config.burstCount || 14);

    if (config.confetti === "yes") {
      fireYesConfetti();
    } else if (config.confetti === "sparkle") {
      fireSparkleConfetti();
    }

    setSavingDirectId(config.id);

    const newAnswer = {
      id: createResponseId(),
      questionId: config.id,
      questionTitle: config.questionTitle,
      choice: config.choice,
      emoji: config.emoji,
      response: config.response,
      timestamp: new Date().toLocaleString(),
    };

    try {
      await addAnswer(newAnswer);
      const nextSaved = { ...savedMap, [config.id]: newAnswer };
      setSavedMap(nextSaved);

      if (
        Boolean(nextSaved.q1 || nextSaved.q2) &&
        Boolean(nextSaved.q3) &&
        nextSaved.q1?.choice === "Yes"
      ) {
        fireYesConfetti();
      }

      const toastCopy = {
        yes: "Yay! Your sweet answer is saved forever 😊💖",
        friends: "Saved! I really appreciate your honesty 🤝",
        more: "Saved! You definitely made me smile 😏💕",
      };
      showToast(config.emoji, toastCopy[config.mood] || "Saved with love! 💖");
    } catch {
      showToast("⚠️", "Failed to send your reply. Please try again.", true);
    } finally {
      setSavingDirectId(null);
    }
  };

  const closeModal = useCallback(() => {
    if (isSubmitting) return;
    setModalOpen(false);
    setFormError("");
    setNameError("");
  }, [isSubmitting]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKeyDown);
    const focusTimer = setTimeout(() => {
      if (currentQ?.id === "q3") {
        nameInputRef.current?.focus();
      } else {
        textareaRef.current?.focus();
      }
    }, 140);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(focusTimer);
    };
  }, [modalOpen, closeModal, currentQ?.id]);

  const submitAnswer = async () => {
    const isOpinion = currentQ.id === "q3";

    if (isOpinion && !senderName.trim()) {
      setNameError("Please enter your good name first 😊");
      setShakeKey((k) => k + 1);
      nameInputRef.current?.focus();
      return;
    }

    if (!inputText.trim()) {
      setFormError(
        currentQ?.mood === "yes"
          ? "Please tell me why you said Yes! This answer is mandatory 😊"
          : currentQ?.mood === "no"
            ? "Please tell me honestly why… this answer is mandatory 🥺"
            : "Please write your thoughts first — this answer is mandatory 💌",
      );
      setShakeKey((k) => k + 1);
      textareaRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    setFormError("");
    setNameError("");

    const finalEmoji = isOpinion ? selectedVibe.emoji : currentQ.emoji;
    const finalChoice = isOpinion ? selectedVibe.label : currentQ.choice;

    const newAnswer = {
      id: createResponseId(),
      questionId: currentQ.id,
      questionTitle: currentQ.questionTitle,
      choice: finalChoice,
      emoji: finalEmoji,
      response: inputText.trim(),
      ...(isOpinion ? { senderName: senderName.trim() } : {}),
      timestamp: new Date().toLocaleString(),
    };

    try {
      await addAnswer(newAnswer);
      const nextSaved = { ...savedMap, [currentQ.id]: newAnswer };
      setSavedMap(nextSaved);
      setModalOpen(false);

      // Celebration burst on save
      triggerBurst(currentQ.mood, 16);
      if (currentQ.mood === "yes") {
        fireYesConfetti();
      } else if (
        Boolean(nextSaved.q1 || nextSaved.q2) &&
        Boolean(nextSaved.q3) &&
        nextSaved.q1?.choice === "Yes"
      ) {
        fireYesConfetti();
      } else if (currentQ.mood === "more") {
        fireSparkleConfetti();
      }

      const toastCopy = {
        yes: "Yay! Your sweet answer is saved forever 😊💖",
        no: "Thank you for being honest with me 🥺💜",
        friends: "Saved! I really appreciate your honesty 🤝",
        more: "Saved! You definitely made me smile 😏💕",
        opinion: "Your heart-to-heart note is saved 💌✨",
      };
      showToast(finalEmoji, toastCopy[currentQ.mood] || "Saved with love! 💖");
    } catch {
      setFormError(
        "Could not send right now. Please check your connection and try again.",
      );
      showToast("⚠️", "Failed to send your reply. Please try again.", true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTextareaKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      submitAnswer();
    }
  };

  const q1Answer = savedMap.q1;
  const q2Answer = savedMap.q2;
  const q3Answer = savedMap.q3;
  const q1Disabled = Boolean(q1Answer || q2Answer);
  const q2Disabled = Boolean(q1Answer || q2Answer);
  const decisionAnswered = Boolean(q1Answer || q2Answer);
  const answeredCount = (decisionAnswered ? 1 : 0) + (q3Answer ? 1 : 0);
  const allAnswered = decisionAnswered && Boolean(q3Answer);

  const getBadgeClass = (ans) => {
    if (!ans) return "choice-badge";
    if (ans.questionId === "q1")
      return ans.choice === "Yes"
        ? "choice-badge choice-yes"
        : "choice-badge choice-no";
    if (ans.questionId === "q2")
      return ans.choice === "Only Friends"
        ? "choice-badge choice-friends"
        : "choice-badge choice-more";
    return "choice-badge choice-opinion";
  };

  return (
    <>
      <AmbientBackground mood={mood} />
      <EmojiBurst bursts={bursts} />

      <div className="page-shell">
        <div className="container-narrow">
          {/* Top Bar */}
          <header className="topbar">
            <div className="brand-mark">
              <span className="anim-heartbeat" aria-hidden="true">
                💖
              </span>
              <span className="brand-mark-script">Just For You</span>
            </div>

            <div
              className="progress-hearts"
              aria-label={`${answeredCount} of 2 answered`}
            >
              <span>
                {[0, 1]
                  .map((idx) => (idx < answeredCount ? "💖" : "🤍"))
                  .join("")}
              </span>
              <span>{answeredCount} / 2 answered</span>
            </div>

            <div className="topbar-actions">
              <button
                onClick={() => {
                  onLogout();
                  navigate("/");
                }}
                className="btn btn-ghost btn-sm"
              >
                Logout
              </button>
            </div>
          </header>

          {/* Hero Intro */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="glass-card hero-card"
          >
            <span className="hero-eyebrow">💌 From My Heart To Yours</span>
            <h1 className="hero-title">
              Hey, <span className="hero-script">Special Someone</span>
            </h1>
            <p className="hero-subtitle">
              मला खूप दिवसांपासून तुझ्यावर क्रश आहे. पण मी स्वभावाने थोडा
              Introvert असल्यामुळे तुझ्याशी जास्त बोलण्याची कधी हिंमतच झाली
              नाही. तुला पाहिलं की माझ्या हृदयाचे ठोके वाढतात. असं का होतं, हे
              मलाही माहीत नाही. खरं सांगायचं तर, मी याआधी या सगळ्या गोष्टींमध्ये
              कधीच फारसा रस घेतला नव्हता. पण जेव्हापासून तुला पाहिलं,
              तेव्हापासून नकळत तुझ्याबद्दल एक वेगळीच ओढ आणि जिव्हाळा निर्माण
              झाला. तुझ्या मनात माझ्याबद्दल काय विचार आहेत, याची मला काहीच
              कल्पना नाही. पण मला मुलींशी फारसं बोलता येत नाही. त्यामुळे मी
              बऱ्याचदा तुला टाळतो किंवा समोर असूनही जास्त बोलत नाही. मला माहीत
              आहे, तुला हे सगळं थोडं वेगळं वाटत असेल. पण खरं सांगायचं तर, मी
              पहिल्यांदाच अशा भावना अनुभवत आहे. कारण मनातलं सांगण्यासाठी कोणाला
              पुढाकार घेऊन बोलणं मला जमत नाही. बाकीच्या गोष्टींमध्ये मी कदाचित
              एवढा कमजोर नसेन, पण या बाबतीत मात्र आहे. मी एकदम साधा आणि सामान्य
              मुलगा आहे. ना फार काही शौक आहेत, ना कसला दिखावा करायची आवड. पण तू
              मला मनापासून आवडतेस. तुला पाहिल्यावर चेहऱ्यावर अचानक हसू येतं. ते
              का येतं, हे मलाही कळत नाही. मला फक्त तुझ्या मनात माझ्याबद्दल काय
              आहे, हे जाणून घ्यायचं आहे. तुझं उत्तर काहीही असो, ते फक्त तुझ्यात
              आणि माझ्यातच राहू दे. हो असो किंवा नाही, पण ही गोष्ट आपल्यापुरतीच
              मर्यादित राहावी, एवढीच इच्छा आहे. कारण मला आपल्या वैयक्तिक
              आयुष्यात इतरांनी हस्तक्षेप करणं आणि नंतर त्याच गोष्टींची चर्चा
              करणं अजिबात आवडत नाही. ही वेबसाइटसुद्धा मी खास याच कारणासाठी बनवली
              आहे. कारण तुझ्याशी समोरासमोर बोलण्याचा आत्मविश्वास माझ्यात नाही.
              तुला जे काही उत्तर द्यायचं आहे, ते मनमोकळेपणाने दे. ते फक्त मी
              माझ्या ॲडमिन पॅनेलमध्ये पाहीन. मला फक्त तुझा प्रामाणिक प्रतिसाद
              हवा आहे. आणि एक गोष्ट स्पष्ट सांगू इच्छितो, तुझं उत्तर काहीही असलं
              तरी त्याचा आपल्या मैत्रीवर परिणाम व्हायला नको. असाही विचार करू
              नकोस की मी तुझ्या मागे लागेन किंवा तुला कोणत्याही गोष्टीसाठी
              जबरदस्ती करेन. तुझा निर्णय मला मनापासून मान्य असेल. मला उगाच
              डेटिंगच्या नावाखाली फिरत राहणं, विनाकारण पैसे खर्च करणं किंवा
              कोणताही दिखावा करणं आवडत नाही. मला नात्यात साधेपणा आणि समजूतदारपणा
              जास्त महत्त्वाचा वाटतो. माझी अपेक्षा एवढीच आहे की, जर तुलाही तसं
              वाटत असेल, तर आठवड्यातून एखाद्या दिवशी सोबत कॉफी किंवा चहा प्यायला
              जावं. कधीतरी बाहेर फिरायला जावं, एकत्र जेवण करावं आणि थोडा वेळ
              एकमेकांसोबत घालवावा. दिवसभर कामाचा ताण तर दोघांनाही असणारच. पण
              कधीतरी संध्याकाळी थोडं फिरायला जावं, कधी एखादा चित्रपट पाहावा,
              अर्थात तुझी इच्छा असेल तरच. एकमेकांना समजून घ्यावं, अडचणीच्या वेळी
              एकमेकांना साथ द्यावी, मनातल्या गोष्टी सांगाव्यात, थोड्या गप्पा
              माराव्यात, एकमेकांची मस्करी करावी... अगदी साधं, सुंदर आणि मनापासून
              असलेलं नातं असावं. आता एक नवीन वर्ष सुरू होणार आहे आणि मला वाटतं
              की या नवीन वर्षाची सुरुवात तुझ्या उत्तरावरून करावी.कारण जर तुझं
              उत्तर होकारार्थी असेल, तर कदाचित आपण एकमेकांना नव्याने जाणून
              घेण्याची सुरुवात करू शकू. आणि जर तुझं उत्तर नकारार्थी असेल, तर
              तेही मला समजून घ्यायचं आहे. कारण सध्या माझ्या मनात तुझ्याबद्दल एक
              वेगळीच ओढ आणि जिव्हाळा निर्माण झाला आहे. मला तू आवडत राहशील, पण
              तुला त्याची कल्पनाही नसेल. आणि भविष्यात कधीतरी तू माझ्यापासून दूर
              गेलीस, तर कदाचित या वाढलेल्या भावनिक गुंतवणुकीमुळे मला जास्त त्रास
              होईल. म्हणूनच तुझं उत्तर मला जाणून घ्यायचं आहे. म्हणजे मनात
              कोणतीही अनिश्चितता राहणार नाही. नवीन वर्ष येत असल्यामुळे मीसुद्धा
              स्वतःमध्ये काही चांगले बदल करण्याचा प्रयत्न करत आहे. जसं की नियमित
              जिम करणं, कधीतरी हेल्दी फूड खाणं, पुस्तकं वाचणं आणि स्वतःला अधिक
              चांगलं बनवणं. पण माझ्यात काही कमतरताही आहेत, हे मला मान्य आहे.
              उदाहरणार्थ, गरज असेल तेव्हाच अभ्यास करणं, आत्मविश्वास वाढवण्यासाठी
              पुरेसे प्रयत्न न करणं आणि इंग्रजी संभाषणात अजूनही सरासरी असणं. अशा
              बऱ्याच गोष्टी आहेत ज्या मला सुधारायच्या आहेत. आणि जर तू माझ्या
              आयुष्याचा एक भाग बनलीस, तर या गोष्टी सुधारण्यासाठी तुझी मदत मिळाली
              तर मला नक्कीच आवडेल. अर्थात, तुलाही ते मनापासून वाटत असेल तरच.
              माझी एक छोटीशी इच्छा आहे... माझी मदत करशील का स्वतःला आणखी चांगलं
              बनवण्यासाठी? माझी जवळची मैत्रीण (Closest Friend) होशील का? बस,
              मला एवढंच सांगायचं होतं. बाकी तुझ्या मनात जे काही असेल, तुला जसं
              योग्य वाटेल तसा निर्णय घे. तुझ्या उत्तराचा मी मनापासून आदर करेन.
              नवीन वर्षाची सुरुवात एका नव्या आशेने करायची आहे... पण ती आशा
              तुझ्यावर लादायची नाही. ❤️
            </p>

            <AnimatePresence mode="wait">
              {MOOD_MESSAGES[mood] && (
                <motion.div
                  key={mood}
                  initial={{ opacity: 0, scale: 0.9, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.3 }}
                  className="mood-banner"
                >
                  <span>{MOOD_MESSAGES[mood].emoji}</span>
                  <span>{MOOD_MESSAGES[mood].text}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.section>

          {/* Question 1 — Featured Proposal */}
          <motion.section
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.55,
              delay: 0.1,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`glass-card question-card question-card-featured ${
              q2Answer ? "question-card-locked" : ""
            }`}
          >
            <div className="question-header-row">
              <span className="step-pill">Question 1 of 3 • The Big One</span>
              {q1Answer && (
                <span className="answered-pill">
                  ✓ Answered: {q1Answer.choice} {q1Answer.emoji}
                </span>
              )}
              {!q1Answer && q2Answer && (
                <span className="locked-pill">
                  🔒 Locked (Question 2 chosen)
                </span>
              )}
            </div>

            <motion.div
              className="question-emoji-hero anim-bob"
              aria-hidden="true"
            >
              {q1Answer ? (q1Answer.choice === "Yes" ? "🥰" : "🥺") : "💍"}
            </motion.div>

            <h2 className="question-title">Will You Be a Part of My Life? 🥰</h2>
            <p className="question-subtitle">
              I would love to start a beautiful relationship with you. Can we move forward together, understanding each other, supporting one another, and finding happiness in the little moments we share?
            </p>

            <div className="cta-row">
              <motion.button
                whileHover={q1Disabled ? undefined : { scale: 1.04 }}
                whileTap={q1Disabled ? undefined : { scale: 0.96 }}
                disabled={q1Disabled || Boolean(savingDirectId)}
                className="btn btn-yes btn-lg btn-shimmer"
                onClick={() =>
                  saveDirectResponse({
                    id: "q1",
                    questionTitle: "Will you be my Girlfriend?",
                    choice: "Yes",
                    mood: "yes",
                    emoji: "😊",
                    response: "Yes, I will! 💖",
                    confetti: "yes",
                    burstCount: 18,
                  })
                }
              >
                {savingDirectId === "q1" ? "Saving… 💌" : "Yes, I will! 💖"}
              </motion.button>

              <motion.button
                whileHover={q1Disabled ? undefined : { scale: 1.03 }}
                whileTap={q1Disabled ? undefined : { scale: 0.96 }}
                disabled={q1Disabled || Boolean(savingDirectId)}
                className="btn btn-no btn-lg"
                onClick={() =>
                  openModal({
                    id: "q1",
                    questionTitle: "Will you be my Girlfriend?",
                    choice: "No",
                    choiceLabel: "No",
                    mood: "no",
                    emoji: "🥺",
                    
                    prompt:
                      "That’s okay — I truly respect your honesty. Please tell me why? and Please keep it private",
                    placeholder:
                      "Share honestly why you said No… I’m listening 💜",
                    submitLabel: "Send My Honest Reply 💌",
                    confetti: null,
                    burstCount: 12,
                  })
                }
              >
                No 🥺
              </motion.button>
            </div>

            {q1Answer && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="saved-preview"
              >
                <div className="saved-preview-head">
                  <span className={getBadgeClass(q1Answer)}>
                    {q1Answer.emoji} {q1Answer.choice}
                  </span>
                  <small style={{ color: "var(--plum-400)", fontWeight: 700 }}>
                    Saved • {q1Answer.timestamp}
                  </small>
                </div>
                <p className="saved-preview-text">“{q1Answer.response}”</p>
              </motion.div>
            )}
          </motion.section>

          {/* Question 2 — Only Friends? */}
          <motion.section
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.55,
              delay: 0.2,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`glass-card question-card ${
              q1Answer ? "question-card-locked" : ""
            }`}
          >
            <div className="question-header-row">
              <span className="step-pill step-pill-friends">
                Question 2 of 3
              </span>
              {q2Answer && (
                <span className="answered-pill">
                  ✓ Answered: {q2Answer.choice} {q2Answer.emoji}
                </span>
              )}
              {!q2Answer && q1Answer && (
                <span className="locked-pill">
                  🔒 Locked (Question 1 chosen)
                </span>
              )}
            </div>

            <div className="question-emoji-hero" aria-hidden="true">
              {q2Answer ? q2Answer.emoji : "🤝"}
            </div>

            <h2 className="question-title">Would You Like Us to Stay Just Friends? 😊</h2>
            <p className="question-subtitle">
              If you don't see me that way, would you prefer that we continue being good friends, just as we are, without changing anything between us?
            </p>

            <div className="cta-row">
              <motion.button
                whileHover={q2Disabled ? undefined : { scale: 1.03 }}
                whileTap={q2Disabled ? undefined : { scale: 0.96 }}
                disabled={q2Disabled || Boolean(savingDirectId)}
                className="btn btn-friends btn-lg"
                onClick={() =>
                  saveDirectResponse({
                    id: "q2",
                    questionTitle: "Should we be only friends?",
                    choice: "Only Friends",
                    mood: "friends",
                    emoji: "🤝",
                    response: "Only Friends 🤝",
                    confetti: null,
                    burstCount: 12,
                  })
                }
              >
                {savingDirectId === "q2" ? "Saving… 💌" : "Only Friends 🤝"}
              </motion.button>

              {/* <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="btn btn-more btn-lg"
                onClick={() =>
                  openModal({
                    id: "q2",
                    questionTitle: "Should we be only friends?",
                    choice: "More Than Friends",
                    choiceLabel: "No, More Than Friends",
                    mood: "more",
                    emoji: "😏",
                    title: "More than friends? 😏",
                    prompt:
                      "Ooh… I love hearing that! Tell me what made you feel that way? (Required)",
                    placeholder: "Tell me more about what you feel… 💕",
                    submitLabel: "Send Reply 💕",
                    confetti: "sparkle",
                    burstCount: 15,
                  })
                }
              >
                More Than Friends 😏
              </motion.button> */}
            </div>

            {q2Answer && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="saved-preview"
              >
                <div className="saved-preview-head">
                  <span className={getBadgeClass(q2Answer)}>
                    {q2Answer.emoji} {q2Answer.choice}
                  </span>
                  <small style={{ color: "var(--plum-400)", fontWeight: 700 }}>
                    Saved • {q2Answer.timestamp}
                  </small>
                </div>
                <p className="saved-preview-text">“{q2Answer.response}”</p>
              </motion.div>
            )}
          </motion.section>

          {/* Question 3 — Her Own Opinion */}
          <motion.section
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.55,
              delay: 0.3,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="glass-card question-card"
          >
            <div className="question-header-row">
              <span className="step-pill step-pill-opinion">
                Question 3 of 3
              </span>
              {q3Answer && (
                <span className="answered-pill">✓ Shared {q3Answer.emoji}</span>
              )}
            </div>

            <div className="question-emoji-hero" aria-hidden="true">
              {q3Answer ? q3Answer.emoji : "💭"}
            </div>

            <h2 className="question-title">Your Own Opinion 💭</h2>
            <p className="question-subtitle">
              No choices, no pressure — tell me in your own words what you truly
              want, feel.
            </p>

            <div className="cta-row">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="btn btn-primary btn-lg btn-shimmer"
                onClick={() =>
                  openModal({
                    id: "q5",
                    questionTitle: "Your Own Opinion — What do you want?",
                    choice: "Own Opinion",
                    choiceLabel: "In Your Own Words",
                    mood: "opinion",
                    emoji: "💭",
                    title: "What you think or your opinion? 💭",
                    
                    placeholder:
                      "",
                    submitLabel: "Send My Opinion ✨",
                    confetti: null,
                    burstCount: 12,
                  })
                }
              >
                {q3Answer ? "Update My Opinion ✍️" : "Write My Opinion ✨"}
              </motion.button>
            </div>

            {q3Answer && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="saved-preview"
              >
                <div className="saved-preview-head">
                  <span className={getBadgeClass(q3Answer)}>
                    {q3Answer.emoji} {q3Answer.choice}
                  </span>
                  {q3Answer.senderName && (
                    <span className="name-badge">
                      👤 {q3Answer.senderName}
                    </span>
                  )}
                  <small style={{ color: "var(--plum-400)", fontWeight: 700 }}>
                    Saved • {q3Answer.timestamp}
                  </small>
                </div>
                <p className="saved-preview-text">“{q3Answer.response}”</p>
              </motion.div>
            )}
          </motion.section>

          {/* Finale Card when all 3 answered */}
          <AnimatePresence>
            {allAnswered && (
              <motion.section
                initial={{ opacity: 0, scale: 0.92, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="glass-card finale-card"
              >
                <div className="finale-emoji anim-heartbeat" aria-hidden="true">
                  {q1Answer?.choice === "Yes" ? "🥰💖🎉" : "💐✨💌"}
                </div>
                <h2 className="finale-title">
                  {q1Answer?.choice === "Yes"
                    ? "Thank you for saying Yes!"
                    : "Thank you for your honesty!"}
                </h2>
                <p className="finale-text">
                  {q1Answer?.choice === "Yes"
                    ? "Every single answer you shared has been saved safely. I can’t stop smiling right now — let’s talk soon! 😊"
                    : "Your honest words mean so much more than anything else. Every answer has been saved safely and I’ll always appreciate you. 💜"}
                </p>
                <button
                  className="btn btn-yes"
                  onClick={() => {
                    if (q1Answer?.choice === "Yes") {
                      fireYesConfetti();
                      triggerBurst("yes", 18);
                    } else {
                      triggerBurst("opinion", 14);
                    }
                  }}
                >
                  {q1Answer?.choice === "Yes"
                    ? "Celebrate Again 🎉"
                    : "Send Good Vibes ✨"}
                </button>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Animated Response Modal */}
      <AnimatePresence>
        {modalOpen && currentQ && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="modal-backdrop"
            onClick={closeModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="response-modal-title"
          >
            <motion.div
              key={`${currentQ.id}-${currentQ.choice}-${shakeKey}`}
              initial={
                shakeKey === 0
                  ? { scale: 0.82, opacity: 0, y: 26 }
                  : {
                      x: [0, -10, 10, -7, 7, -3, 3, 0],
                      scale: 1,
                      opacity: 1,
                      y: 0,
                    }
              }
              animate={{ scale: 1, opacity: 1, y: 0, x: 0 }}
              exit={{ scale: 0.88, opacity: 0, y: 18 }}
              transition={{
                duration: shakeKey === 0 ? 0.34 : 0.4,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="glass-card-strong modal-card"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="modal-top-bar"
                style={{ background: MODAL_ACCENTS[currentQ.mood] }}
              />

              <button
                type="button"
                className="modal-close"
                onClick={closeModal}
                aria-label="Close popup"
              >
                ✕
              </button>

              <motion.div
                className="modal-emoji"
                animate={
                  currentQ.mood === "yes"
                    ? { scale: [1, 1.18, 1], rotate: [0, -8, 8, 0] }
                    : currentQ.mood === "no"
                      ? { y: [0, -5, 0], rotate: [-6, 6, -6] }
                      : { scale: [1, 1.1, 1], y: [0, -5, 0] }
                }
                transition={{
                  duration: 1.6,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                {currentQ.id === "q3" ? selectedVibe.emoji : currentQ.emoji}
              </motion.div>

              <div>
                <span className={MODAL_BADGE_STYLES[currentQ.mood]}>
                  {currentQ.id === "q3"
                    ? `${selectedVibe.emoji} Feeling ${selectedVibe.label}`
                    : `${currentQ.emoji} ${currentQ.choiceLabel}`}
                </span>
              </div>

              <h3 id="response-modal-title" className="modal-title">
                {currentQ.title}
              </h3>
              <p className="modal-prompt">{currentQ.prompt}</p>

              {/* Mood Vibe Chips for Question 3 */}
              {currentQ.id === "q3" && (
                <div
                  className="vibe-picker"
                  role="group"
                  aria-label="Choose your mood"
                >
                  {OPINION_VIBES.map((vibe) => (
                    <button
                      key={vibe.id}
                      type="button"
                      className={`vibe-chip ${selectedVibe.id === vibe.id ? "active" : ""}`}
                      onClick={() => setSelectedVibe(vibe)}
                    >
                      {vibe.emoji} {vibe.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Good Name Input for Question 3 */}
              {currentQ.id === "q3" && (
                <div className="field-group" style={{ marginBottom: "14px" }}>
                  <label className="field-label" htmlFor="opinion-good-name">
                    Your Good Name{" "}
                    <span style={{ color: "var(--rose-500)" }}>*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="opinion-good-name"
                    type="text"
                    className={`romantic-input ${nameError ? "has-error" : ""}`}
                    placeholder="Enter your good name ✨"
                    value={senderName}
                    onChange={(e) => {
                      setSenderName(e.target.value);
                      if (nameError) setNameError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        textareaRef.current?.focus();
                      }
                    }}
                    maxLength={80}
                    aria-required="true"
                    aria-invalid={Boolean(nameError)}
                  />
                  {nameError && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="inline-error"
                      style={{ marginTop: "8px" }}
                      role="alert"
                    >
                      {nameError}
                    </motion.p>
                  )}
                </div>
              )}

              <textarea
                ref={textareaRef}
                className={`romantic-textarea ${formError ? "has-error" : ""}`}
                placeholder={currentQ.placeholder}
                value={inputText}
                onChange={(e) => {
                  setInputText(e.target.value);
                  if (formError) setFormError("");
                }}
                onKeyDown={handleTextareaKeyDown}
                maxLength={1000}
                aria-required="true"
                aria-invalid={Boolean(formError)}
              />

              <div className="textarea-meta">
                <span className="mandatory-tag">* Required answer</span>
                <span>{inputText.length} / 1000</span>
              </div>

              {formError && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="inline-error"
                  role="alert"
                >
                  {formError}
                </motion.p>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSubmitting}
                  className="btn btn-ghost"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={submitAnswer}
                  disabled={isSubmitting}
                  className={`btn ${
                    currentQ.mood === "yes"
                      ? "btn-yes"
                      : currentQ.mood === "no"
                        ? "btn-no"
                        : currentQ.mood === "friends"
                          ? "btn-friends"
                          : currentQ.mood === "more"
                            ? "btn-more"
                            : "btn-primary"
                  }`}
                >
                  {isSubmitting ? "Sending… 💌" : currentQ.submitLabel}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* In-App Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.94 }}
            className="toast-container"
            role="status"
            aria-live="polite"
          >
            <div className={`toast-card ${toast.isError ? "toast-error" : ""}`}>
              <span style={{ fontSize: "1.5rem" }}>{toast.emoji}</span>
              <span>{toast.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

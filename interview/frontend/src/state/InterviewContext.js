import React, { createContext, useContext, useMemo, useState } from "react";

const InterviewContext = createContext(null);

export function InterviewProvider({ children }) {
  const [user, setUser] = useState(null);
  const [skills, setSkills] = useState([]);
  const [selectedSkill, setSelectedSkill] = useState("");
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [feedback, setFeedback] = useState("");

  const handleSetSkills = (newSkills) => {
    setSkills(newSkills);
    // Auto-select first skill if none selected
    if (newSkills.length > 0 && !selectedSkill) {
      setSelectedSkill(newSkills[0]);
    }
  };

  const value = useMemo(
    () => ({
      user,
      setUser,
      skills,
      setSkills: handleSetSkills,
      selectedSkill,
      setSelectedSkill,
      questions,
      setQuestions,
      answers,
      setAnswers,
      feedback,
      setFeedback
    }),
    [user, skills, selectedSkill, questions, answers, feedback]
  );

  return <InterviewContext.Provider value={value}>{children}</InterviewContext.Provider>;
}

export function useInterview() {
  const ctx = useContext(InterviewContext);
  if (!ctx) throw new Error("useInterview must be used within InterviewProvider");
  return ctx;
}



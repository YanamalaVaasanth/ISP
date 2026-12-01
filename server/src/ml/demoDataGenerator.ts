export interface DemoSession {
  topic: string;
  subject: string;
  students: number;
  feedbackCounts: { understand: number; needExample: number; dontUnderstand: number };
  understandingScores: number[];
  questions: string[];
  interventions: any[];
  duration: number;
  isDemo: boolean;
}

const TOPICS = ['Recursion', 'Arrays', 'Trees', 'Graphs', 'Sorting', 'Linked Lists', 'Hash Tables'];
const SUBJECT = 'Computer Science';

export function generateDemoSessions(count: number): DemoSession[] {
  const sessions: DemoSession[] = [];
  
  for (let i = 0; i < count; i++) {
    const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)];
    const students = 30 + Math.floor(Math.random() * 20);
    const duration = 45 + Math.floor(Math.random() * 30);
    
    const scenario = Math.random();
    let scores: number[] = [];
    let feedbackCounts = { understand: 0, needExample: 0, dontUnderstand: 0 };
    
    if (scenario < 0.25) { // High understanding
      scores = Array(5).fill(0).map(() => 80 + Math.random() * 20);
      feedbackCounts = { understand: 25, needExample: 5, dontUnderstand: 2 };
    } else if (scenario < 0.5) { // Gradual decline
      let current = 90;
      scores = Array(5).fill(0).map(() => {
        current -= 10 + Math.random() * 5;
        return current;
      });
      feedbackCounts = { understand: 10, needExample: 15, dontUnderstand: 10 };
    } else if (scenario < 0.75) { // Sudden drop
      scores = [90, 85, 40, 35, 30];
      feedbackCounts = { understand: 5, needExample: 10, dontUnderstand: 20 };
    } else { // Consistently low
      scores = Array(5).fill(0).map(() => 30 + Math.random() * 20);
      feedbackCounts = { understand: 2, needExample: 10, dontUnderstand: 25 };
    }
    
    sessions.push({
      topic,
      subject: SUBJECT,
      students,
      feedbackCounts,
      understandingScores: scores,
      questions: ['What is the base case?', 'How does it use the stack?'],
      interventions: scenario > 0.5 ? [{ type: 'clarification', timestamp: 20 }] : [],
      duration,
      isDemo: true
    });
  }
  
  return sessions;
}

export function generateTrainingData(sessions: DemoSession[]): { X: number[][]; y: number[] } {
  const X: number[][] = [];
  const y: number[] = [];
  
  for (const session of sessions) {
    const score = session.understandingScores[session.understandingScores.length - 1] || 0;
    const prevScore = session.understandingScores[0] || 0;
    const decline = prevScore > 0 ? (prevScore - score) / prevScore : 0;
    const totalFeedback = session.feedbackCounts.understand + session.feedbackCounts.needExample + session.feedbackCounts.dontUnderstand;
    const dontUnderstandPct = totalFeedback ? (session.feedbackCounts.dontUnderstand / totalFeedback) * 100 : 0;
    
    const features = [
      score,
      prevScore,
      decline,
      dontUnderstandPct,
      totalFeedback ? (session.feedbackCounts.needExample / totalFeedback) * 100 : 0,
      session.questions.length / session.duration,
      100, // attendance
      (totalFeedback / session.students) * 100,
      session.duration / 2,
      session.duration,
      70, // historical topic
      75, // prev session
      session.interventions.length,
      10 // prev intervention effectiveness
    ];
    
    X.push(features);
    // Needs intervention if score < 60
    y.push(score < 60 ? 1 : 0);
  }
  
  return { X, y };
}

export function generateTopicTrainingData(sessions: DemoSession[]): { X: number[][]; y: number[] } {
  const X: number[][] = [];
  const y: number[] = [];
  
  for (const session of sessions) {
    const finalScore = session.understandingScores[session.understandingScores.length - 1] || 0;
    
    const features = [
      70, // avg historical
      session.questions.length,
      100, // attendance
      session.duration,
      75 // avg prev topic
    ];
    
    X.push(features);
    y.push(finalScore); // predict final score
  }
  
  return { X, y };
}

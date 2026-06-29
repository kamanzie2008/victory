const calculateGrade = (totalScore) => {
  if (totalScore >= 75) return { grade: 'A', remark: 'Excellent' };
  if (totalScore >= 65) return { grade: 'B', remark: 'Very Good' };
  if (totalScore >= 50) return { grade: 'C', remark: 'Good' };
  if (totalScore >= 40) return { grade: 'D', remark: 'Fair' };
  return { grade: 'F', remark: 'Fail' };
};

const calculateRankings = (students) => {
  const sorted = [...students].sort((a, b) => b.total - a.total);
  return sorted.map((s, i) => ({ ...s, position: i + 1 }));
};

const getPassRate = (marks) => {
  if (!marks.length) return 0;
  const passed = marks.filter(m => m.total_score >= 40).length;
  return ((passed / marks.length) * 100).toFixed(1);
};

const getClassStats = (marks) => {
  if (!marks.length) return null;
  const scores = marks.map(m => parseFloat(m.total_score) || 0);
  return {
    average: (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1),
    highest: Math.max(...scores),
    lowest: Math.min(...scores),
    pass_rate: getPassRate(marks),
  };
};

module.exports = { calculateGrade, calculateRankings, getPassRate, getClassStats };

const { HttpError } = require('../utils/http');
const { CATEGORIES, MOODS, SEASONS, PURPOSES } = require('../utils/constants');

const ANSWER_RULES = {
  mood: MOODS,
  season: SEASONS,
  category: CATEGORIES,
  purpose: PURPOSES,
};

exports.validateAnswers = (req, res, next) => {
  const answers = {};
  for (const [key, allowed] of Object.entries(ANSWER_RULES)) {
    const value = req.body[key];
    if (value === undefined || value === null || value === '') {
      answers[key] = '';
      continue;
    }
    if (!allowed.includes(value)) throw new HttpError(400, `${key}는 ${allowed.join(', ')} 중 하나여야 합니다.`);
    answers[key] = value;
  }
  if (!answers.mood && !answers.season && !answers.category && !answers.purpose) {
    throw new HttpError(400, '최소 한 개 이상의 답변을 선택해 주세요.');
  }

  req.validated = { answers };
  next();
};

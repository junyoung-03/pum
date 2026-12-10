const { HttpError, parsePaging, toInt, requireText } = require('../utils/http');

const checkRating = (rating) => toInt(rating, '별점(rating)', { min: 1, max: 5 });
const checkContent = (content) => requireText(content, '후기 내용(content)', 1000);

exports.validateReviewQuery = (req, res, next) => {
  const { perfumeId, sort = 'latest' } = req.query;
  const { page, limit, offset } = parsePaging(req.query, 10, 50);

  if (!['latest', 'rating'].includes(sort)) throw new HttpError(400, 'sort는 latest 또는 rating이어야 합니다.');

  req.validated = { perfumeId, sort, page, limit, offset };
  next();
};

exports.validateReviewCreate = (req, res, next) => {
  const { perfumeId } = req.body;
  if (!perfumeId) throw new HttpError(400, '향수(perfumeId)를 선택해 주세요.');
  const rating = checkRating(req.body.rating);
  const content = checkContent(req.body.content);

  req.validated = { perfumeId, rating, content };
  next();
};

exports.validateReviewUpdate = (req, res, next) => {
  const { rating, content } = req.body;
  if (rating === undefined && content === undefined) throw new HttpError(400, '수정할 별점 또는 내용을 입력해 주세요.');

  const updates = {};
  if (rating !== undefined) updates.rating = checkRating(rating);
  if (content !== undefined) updates.content = checkContent(content);

  req.validated = { updates };
  next();
};

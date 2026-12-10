// 2. 리뷰 라우터 /api/reviews  (6개)
// GET    /                    목록 (향수별 필터·정렬·페이지)
// GET    /stats/:perfumeId    향수별 평균 별점·리뷰 수·별점 분포
// GET    /:id                 상세
// POST   /                    작성 (로그인)
// PUT    /:id                 수정 (본인만)
// DELETE /:id                 삭제 (본인만)
const express = require('express');
const { Review } = require('../models');
const { auth } = require('../middlewares/auth');
const { asyncHandler, ok, pagination } = require('../utils/http');

const { validateReviewQuery, validateReviewCreate, validateReviewUpdate } = require('../validators/reviews');

const router = express.Router();

/**
 * [기능 API] 리뷰 목록 조회 (향수별 필터링, 정렬 및 페이징)
 * - Method / Path: GET /api/reviews
 * - Query Params: perfumeId(특정 향수), sort(latest: 최신순 / rating: 별점 높은 순), page, limit
 * - 핵심 로직: Sequelize include로 작성자 정보와 향수 정보를 함께 조회
 */
router.get(
  '/',
  validateReviewQuery,
  asyncHandler(async (req, res) => {
    const { perfumeId, sort, page, limit, offset } = req.validated;
    const { count: total, rows: reviews } = await Review.listPage({ perfumeId, sort, limit, offset });

    ok(res, reviews, 200, { pagination: pagination(page, limit, total) });
  })
);

/**
 * [기능 API] 향수별 별점 통계 조회 (평균 별점 및 1~5점 분포 집계)
 * - Method / Path: GET /api/reviews/stats/:perfumeId
 * - 핵심 로직: Sequelize 집계 쿼리를 실행하여 총 리뷰 수, 소수점 첫째 자리 평균 별점, 1~5점별 개수를 계산
 */
router.get(
  '/stats/:perfumeId',
  asyncHandler(async (req, res) => {
    const { perfumeId } = req.params;
    ok(res, await Review.statistics(perfumeId));
  })
);

// 상세: GET /api/reviews/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const review = await Review.findDetail(req.params.id);
    ok(res, review);
  })
);

/**
 * [기능 API] 리뷰 작성 (로그인 필수, 어뷰징/별점 조작 방지)
 * - Method / Path: POST /api/reviews
 * - Request Body: { perfumeId, rating(1~5), content }
 * - 핵심 로직 & 보안:
 *   1) 한 사용자가 동일 향수에 여러 번 리뷰를 남겨 별점을 조작하는 것을 방지
 *   2) DB 복합 유니크 제약 `UNIQUE (user_id, perfume_id)`로 중복 작성 시 409 Conflict 응답
 */
router.post(
  '/',
  auth,
  validateReviewCreate,
  asyncHandler(async (req, res) => {
    const { perfumeId, rating, content } = req.validated;
    const review = await Review.createReview({ userId: req.user.id, perfumeId, rating, content });
    ok(res, review, 201);
  })
);

// 수정: PUT /api/reviews/:id  { rating?, content? }
router.put(
  '/:id',
  auth,
  validateReviewUpdate,
  asyncHandler(async (req, res) => {
    const { updates } = req.validated;
    const updated = await Review.changeOwn(req.params.id, req.user.id, updates);
    ok(res, updated);
  })
);

// 삭제: DELETE /api/reviews/:id
router.delete(
  '/:id',
  auth,
  asyncHandler(async (req, res) => {
    await Review.removeOwn(req.params.id, req.user.id);
    ok(res, { id: Number(req.params.id), message: '리뷰가 삭제되었습니다.' });
  })
);

module.exports = router;

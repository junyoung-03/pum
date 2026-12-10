// 회원 라우터 /api/users  (과제 라우터 개수에서 제외)
// POST   /signup  회원가입
// POST   /login   로그인 (토큰 발급)
// POST   /logout  로그아웃
// GET    /me      내 정보 조회
// PUT    /me      닉네임·비밀번호 수정
// DELETE /me      회원 탈퇴
const express = require('express');
const { User } = require('../models');
const { auth, signToken, revokeToken } = require('../middlewares/auth');
const { asyncHandler, ok } = require('../utils/http');

const { validateSignup, validateLogin, validateProfileUpdate } = require('../validators/users');

const router = express.Router();

/**
 * [회원 API] 회원가입
 * - Method / Path: POST /api/users/signup
 * - Request Body: { email, password, nickname }
 * - 핵심 로직 & 보안: 이메일 정규식 검증, 이메일/닉네임 중복 체크(409), 비밀번호 단방향 암호화(bcrypt.hash)
 */
router.post(
  '/signup',
  validateSignup,
  asyncHandler(async (req, res) => {
    const user = await User.register(req.validated);
    ok(res, user, 201);
  })
);

/**
 * [회원 API] 로그인 (JWT 토큰 발급)
 * - Method / Path: POST /api/users/login
 * - Request Body: { email, password }
 * - 핵심 로직 & 보안: bcrypt.compare로 비밀번호 일치 검증 후 고유 ID(jti)가 포함된 JWT 토큰 발급
 */
router.post(
  '/login',
  validateLogin,
  asyncHandler(async (req, res) => {
    const { email, password } = req.validated;
    const user = await User.authenticate(email, password);
    ok(res, { token: signToken(user), user });
  })
);

/**
 * [회원 API] 로그아웃 (JWT 토큰 DB 영속 폐기)
 * - Method / Path: POST /api/users/logout
 * - 핵심 로직 & 보안: 토큰의 jti를 revoked_tokens DB 테이블에 영속 저장하여 서버가 재부팅되어도 토큰 재사용을 영구 차단
 */
router.post(
  '/logout',
  auth,
  asyncHandler(async (req, res) => {
    await revokeToken(req.tokenId, req.tokenExp);
    ok(res, { message: '로그아웃되었습니다.' });
  })
);

/**
 * [기능 API] 내 프로필 정보 조회
 * - Method / Path: GET /api/users/me
 * - Auth: 로그인 필수
 * - 핵심 로직: 현재 토큰의 사용자 ID로 회원 정보(이메일, 닉네임, 역할, 가입일) 반환
 */
router.get(
  '/me',
  auth,
  asyncHandler(async (req, res) => {
    const user = await User.findProfile(req.user.id);
    ok(res, user);
  })
);

/**
 * [회원 API] 내 정보 및 비밀번호 수정 (보안 강화)
 * - Method / Path: PUT /api/users/me
 * - Request Body: { nickname?, password?, currentPassword? }
 * - 핵심 로직 & 보안: 비밀번호 변경 시 반드시 currentPassword를 받아 기존 비밀번호와 일치하는지 bcrypt 검증 후 새 비밀번호 반영
 */
router.put(
  '/me',
  auth,
  validateProfileUpdate,
  asyncHandler(async (req, res) => {
    const { changes } = req.validated;
    const user = await User.changeProfile(req.user.id, changes);
    ok(res, user);
  })
);

/**
 * [기능 API] 회원 탈퇴
 * - Method / Path: DELETE /api/users/me
 * - Auth: 로그인 필수
 * - 핵심 로직: 회원 삭제 시 DB 외래키 CASCADE로 작성했던 찜, 리뷰, 판매글 연쇄 삭제 및 토큰 영구 폐기
 */
router.delete(
  '/me',
  auth,
  asyncHandler(async (req, res) => {
    await User.removeProfile(req.user.id);
    await revokeToken(req.tokenId, req.tokenExp);
    ok(res, { message: '회원 탈퇴가 완료되었습니다.' });
  })
);

module.exports = router;

const { HttpError, requireText } = require('../utils/http');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkPassword(password) {
  if (typeof password !== 'string' || password.length < 6 || password.length > 50) {
    throw new HttpError(400, '비밀번호는 6~50자로 입력해 주세요.');
  }
}

function checkNickname(nickname) {
  const value = requireText(nickname, '닉네임', 20);
  if (value.length < 2) throw new HttpError(400, '닉네임은 2~20자로 입력해 주세요.');
  return value;
}

exports.validateSignup = (req, res, next) => {
  const { email, password, nickname } = req.body;
  if (typeof email !== 'string' || !EMAIL_RE.test(email)) throw new HttpError(400, '올바른 이메일을 입력해 주세요.');
  checkPassword(password);
  const nick = checkNickname(nickname);

  req.validated = { email, password, nickname: nick };
  next();
};

exports.validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) throw new HttpError(400, '이메일과 비밀번호를 입력해 주세요.');

  req.validated = { email, password };
  next();
};

exports.validateProfileUpdate = (req, res, next) => {
  const { nickname, password, currentPassword } = req.body;
  if (nickname === undefined && password === undefined) {
    throw new HttpError(400, '수정할 닉네임 또는 비밀번호를 입력해 주세요.');
  }

  const changes = {};
  if (nickname !== undefined) changes.nickname = checkNickname(nickname);
  if (password !== undefined) {
    if (!currentPassword) throw new HttpError(400, '현재 비밀번호를 입력해 주세요.');
    checkPassword(password);
    changes.password = password;
    changes.currentPassword = currentPassword;
  }

  req.validated = { changes };
  next();
};

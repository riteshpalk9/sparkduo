import test from 'node:test';
import assert from 'node:assert/strict';
import {
  registerSchema,
  loginSchema,
  verifyOtpSchema,
  resetPasswordSchema,
  postMessageSchema,
  swipeSchema,
  selectDuoSchema,
  rankDatesSchema,
  scheduleDateSchema,
  respondInviteSchema,
  toggleLastActiveSchema
} from '../src/schemas/index.js';

test('Unit Tests: Request Validation Schemas with Zod', async (t) => {

  await t.test('Auth: registerSchema validates valid payload', () => {
    const valid = {
      email: 'alex@example.com',
      password: 'StrongPassword@123',
      name: 'Alex Dater',
      age: 28,
      profession: 'Software Engineer',
      location: 'Chicago, IL'
    };
    const parsed = registerSchema.body.parse(valid);
    assert.equal(parsed.email, 'alex@example.com');
  });

  await t.test('Auth: registerSchema rejects invalid email format', () => {
    assert.throws(() => {
      registerSchema.body.parse({
        email: 'invalid-email-format',
        password: 'StrongPassword@123'
      });
    }, /Please provide a valid email address/);
  });

  await t.test('Auth: registerSchema rejects weak passwords (<8 chars or missing numbers/uppercase)', () => {
    assert.throws(() => {
      registerSchema.body.parse({
        email: 'alex@example.com',
        password: 'weak'
      });
    }, /Password must be at least 8 characters long/);

    assert.throws(() => {
      registerSchema.body.parse({
        email: 'alex@example.com',
        password: 'alllowercase123'
      });
    }, /Password must be at least 8 characters long/);
  });

  await t.test('Auth: loginSchema requires email and password', () => {
    assert.throws(() => {
      loginSchema.body.parse({});
    }, /Email and password are required/);

    const valid = loginSchema.body.parse({ email: 'test@example.com', password: 'SecretPassword' });
    assert.equal(valid.email, 'test@example.com');
  });

  await t.test('Auth: verifyOtpSchema coerces numeric OTP to string', () => {
    const result = verifyOtpSchema.body.parse({ email: 'test@example.com', otp: 123456 });
    assert.equal(result.otp, '123456');
    assert.equal(typeof result.otp, 'string');
  });

  await t.test('Candidates: swipeSchema validates enum actions (like, pass, super_spark)', () => {
    const validLike = swipeSchema.body.parse({ candidateId: 'cand_maya', action: 'like' });
    assert.equal(validLike.action, 'like');

    const validSuper = swipeSchema.body.parse({ candidateId: 'cand_maya', action: 'super_spark' });
    assert.equal(validSuper.action, 'super_spark');

    assert.throws(() => {
      swipeSchema.body.parse({ candidateId: 'cand_maya', action: 'dislike' });
    }, /action must be like, pass, or super_spark/);
  });

  await t.test('Duo: selectDuoSchema requires candidateId', () => {
    assert.throws(() => {
      selectDuoSchema.body.parse({});
    }, /candidateId is required/);

    const valid = selectDuoSchema.body.parse({ candidateId: 'cand_julian' });
    assert.equal(valid.candidateId, 'cand_julian');
  });

  await t.test('Dates: rankDatesSchema requires non-empty array of IDs', () => {
    assert.throws(() => {
      rankDatesSchema.body.parse({ rankedActivityIds: [] });
    }, /rankedActivityIds must be a non-empty array/);

    assert.throws(() => {
      rankDatesSchema.body.parse({ rankedActivityIds: 'not-an-array' });
    }, /rankedActivityIds must be a non-empty array/);

    const valid = rankDatesSchema.body.parse({ rankedActivityIds: ['act_1', 'act_2'] });
    assert.deepEqual(valid.rankedActivityIds, ['act_1', 'act_2']);
  });

  await t.test('Dates: scheduleDateSchema requires activityTitle, dateTime, and venueName', () => {
    assert.throws(() => {
      scheduleDateSchema.body.parse({ activityTitle: 'Coffee' });
    }, /activityTitle, dateTime, and venueName are required/);

    const valid = scheduleDateSchema.body.parse({
      activityTitle: 'Ceramic Studio',
      dateTime: 'Saturday 3:00 PM',
      venueName: 'Clay Loft'
    });
    assert.equal(valid.venueName, 'Clay Loft');
  });

  await t.test('Dates: respondInviteSchema only allows accept or reschedule', () => {
    const validAccept = respondInviteSchema.body.parse({ action: 'accept' });
    assert.equal(validAccept.action, 'accept');

    assert.throws(() => {
      respondInviteSchema.body.parse({ action: 'cancel' });
    }, /action must be either accept or reschedule/);
  });

  await t.test('Matches: postMessageSchema enforces length boundary (1 to 2000 chars)', () => {
    assert.throws(() => {
      postMessageSchema.body.parse({ text: '   ' });
    }, /Message text cannot be empty/);

    const giantText = 'Z'.repeat(2001);
    assert.throws(() => {
      postMessageSchema.body.parse({ text: giantText });
    }, /Message cannot exceed 2000 characters/);

    const valid = postMessageSchema.body.parse({ text: 'Hello Maya! Lovely meeting you.' });
    assert.equal(valid.text, 'Hello Maya! Lovely meeting you.');
  });

  await t.test('Profile: toggleLastActiveSchema validates boolean requirement', () => {
    assert.throws(() => {
      toggleLastActiveSchema.body.parse({ showLastActive: 'yes' });
    }, /showLastActive must be a boolean/);

    const valid = toggleLastActiveSchema.body.parse({ showLastActive: false });
    assert.equal(valid.showLastActive, false);
  });

});

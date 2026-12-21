const test = require('node:test');
const assert = require('node:assert/strict');
const { getMentorRecommendations } = require('./mentorship-matcher');

test('returns no recommendations when there are no opted-in mentors', async () => {
  const result = await getMentorRecommendations({
    goal: 'I want to become a backend engineer',
    skills: 'Node.js, SQL',
    industry: 'Technology',
    candidates: []
  });
  assert.equal(result.mode, 'none');
  assert.deepEqual(result.recommendations, []);
});

test('fallback recommendations only reference supplied alumni records', async () => {
  const oldKey = process.env.LLM_API_KEY;
  const oldModel = process.env.LLM_MODEL;
  delete process.env.LLM_API_KEY;
  delete process.env.LLM_MODEL;

  try {
    const candidates = [
      {
        alumni_id: 41, full_name: 'Ayesha Khan', job_title: 'Backend Engineer',
        company: 'Example Tech', department: 'Computer Science',
        skills: 'Node.js, SQL, Express', bio: 'Builds backend APIs.',
        open_to_mentor: 1
      },
      {
        alumni_id: 42, full_name: 'Sara Ali', job_title: 'Graphic Designer',
        company: 'Creative Studio', department: 'Design',
        skills: 'Illustrator, Photoshop', bio: 'Designs brand identities.',
        open_to_mentor: 1
      }
    ];

    const result = await getMentorRecommendations({
      goal: 'I want to become a backend engineer',
      skills: 'Node.js, SQL',
      industry: 'Technology',
      candidates
    });

    assert.equal(result.mode, 'fallback');
    assert.ok(result.recommendations.length > 0);
    assert.ok(result.recommendations.every((item) => candidates.some((candidate) => candidate.alumni_id === item.mentor_id)));
    assert.equal(result.recommendations[0].mentor_id, 41);
  } finally {
    if (oldKey === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = oldKey;
    if (oldModel === undefined) delete process.env.LLM_MODEL;
    else process.env.LLM_MODEL = oldModel;
  }
});

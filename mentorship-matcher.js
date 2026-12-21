const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';

const normalize = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9+#. ]/g, ' ').split(/\s+/).filter(Boolean);
const unique = (items) => [...new Set(items)];

function fallbackRecommendations(goal, skills, industry, candidates) {
  const wantedSkills = unique(normalize(skills));
  const goalWords = unique(normalize(goal)).filter((word) => word.length > 2);
  const industryWords = unique(normalize(industry)).filter((word) => word.length > 2);
  return candidates.map((mentor) => {
    const mentorSkills = unique(normalize(mentor.skills));
    const profileWords = unique(normalize([
      mentor.job_title, mentor.company, mentor.department, mentor.bio,
      mentor.employment_status, mentor.skills
    ].join(' ')));
    const skillMatches = wantedSkills.filter((skill) => mentorSkills.includes(skill));
    const goalMatches = goalWords.filter((word) => profileWords.includes(word));
    const industryMatches = industryWords.filter((word) => profileWords.includes(word));
    const score = Math.min(98, 35 + skillMatches.length * 12 + goalMatches.length * 4 + industryMatches.length * 6 + (mentor.open_to_mentor ? 8 : 0));
    const reasonParts = [];
    if (skillMatches.length) reasonParts.push('Relevant skills: ' + skillMatches.slice(0, 4).join(', '));
    if (industryMatches.length) reasonParts.push('Industry overlap: ' + industryMatches.slice(0, 3).join(', '));
    if (mentor.job_title || mentor.company) reasonParts.push([mentor.job_title, mentor.company].filter(Boolean).join(' at '));
    if (!reasonParts.length) reasonParts.push('This alumnus has volunteered to support mentorship.');
    return {
      mentor_id: mentor.alumni_id,
      score,
      reason: reasonParts.join('. ').slice(0, 240)
    };
  }).sort((a, b) => b.score - a.score).slice(0, 5);
}

function parseJson(content) {
  const cleaned = String(content || '').trim().replace(/^\`\`\`(?:json)?\s*/i, '').replace(/\s*\`\`\`$/, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('The AI response was not valid JSON.');
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function getMentorRecommendations({ goal, skills, industry, candidates }) {
  if (!candidates.length) return { recommendations: [], mode: 'none' };

  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL;
  if (!apiKey || !model) {
    return {
      recommendations: fallbackRecommendations(goal, skills, industry, candidates),
      mode: 'fallback',
      warning: 'LLM_API_KEY and LLM_MODEL are not configured. Showing transparent skills-based recommendations until an API key is added.'
    };
  }

  const baseUrl = (process.env.LLM_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '');
  const safeCandidates = candidates.map((mentor) => ({
    id: mentor.alumni_id,
    name: mentor.full_name,
    role: mentor.job_title || '',
    company: mentor.company || '',
    department: mentor.department || '',
    graduation_year: mentor.graduation_year || null,
    skills: mentor.skills || '',
    bio: String(mentor.bio || '').slice(0, 350)
  }));

  try {
    const response = await fetch(baseUrl + '/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json',
        ...(process.env.LLM_HTTP_REFERER ? { 'HTTP-Referer': process.env.LLM_HTTP_REFERER } : {}),
        ...(process.env.LLM_APP_NAME ? { 'X-Title': process.env.LLM_APP_NAME } : {})
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: 'You are a careful alumni mentorship matching assistant. Recommend only candidate IDs supplied in the user message. Do not invent people, credentials, skills, or facts. Return JSON only in this shape: {"recommendations":[{"mentor_id":123,"score":0,"reason":"short evidence-based explanation"}]}. Scores must be integers from 0 to 100. Return at most 5 recommendations.'
          },
          {
            role: 'user',
            content: JSON.stringify({
              student_goal: String(goal).slice(0, 700),
              skills_of_interest: String(skills).slice(0, 500),
              preferred_industry: String(industry).slice(0, 150),
              available_mentors: safeCandidates
            })
          }
        ]
      }),
      signal: AbortSignal.timeout(20000)
    });

    if (!response.ok) throw new Error('LLM provider returned HTTP ' + response.status);
    const payload = await response.json();
    const parsed = parseJson(payload.choices?.[0]?.message?.content);
    const validIds = new Set(candidates.map((mentor) => Number(mentor.alumni_id)));
    const recommendations = (Array.isArray(parsed.recommendations) ? parsed.recommendations : [])
      .filter((item) => validIds.has(Number(item.mentor_id)))
      .map((item) => ({
        mentor_id: Number(item.mentor_id),
        score: Math.max(0, Math.min(100, Math.round(Number(item.score) || 0))),
        reason: String(item.reason || 'Relevant experience for your stated goal.').slice(0, 240)
      }))
      .filter((item, index, all) => all.findIndex((other) => other.mentor_id === item.mentor_id) === index)
      .slice(0, 5);

    if (!recommendations.length) throw new Error('The AI did not return any valid mentor IDs.');
    return { recommendations, mode: 'ai' };
  } catch (error) {
    return {
      recommendations: fallbackRecommendations(goal, skills, industry, candidates),
      mode: 'fallback',
      warning: 'AI matching is temporarily unavailable (' + String(error.message || 'provider error').slice(0, 120) + '). Showing skills-based recommendations instead.'
    };
  }
}

module.exports = { getMentorRecommendations };

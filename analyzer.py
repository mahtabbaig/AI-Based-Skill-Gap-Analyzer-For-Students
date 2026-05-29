import anthropic
import json
import os

# Reads ANTHROPIC_API_KEY from environment variable
client = anthropic.Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY"))

SYSTEM_PROMPT = """You are an expert career counselor and placement advisor.
Analyze student profiles against industry expectations and return structured 
skill gap reports in JSON. Be specific, realistic, and actionable."""

def build_prompt(profile: dict) -> str:
    return f"""Analyze this student profile and return a JSON skill gap report.

Student Profile:
- Name: {profile.get('name', 'Student')}
- Branch & Year: {profile.get('branch', 'Not specified')}
- Target Domain: {profile.get('domain', 'Software Development')}
- CGPA: {profile.get('cgpa', 'Not provided')}
- Known Skills: {profile.get('skills', 'None listed')}
- Projects: {profile.get('projects', 'None')}
- Certifications: {profile.get('certifications', 'None')}
- Coding Activity: {profile.get('coding_activity', 'None')}
- Experience: {profile.get('experience', 'None')}

Return ONLY valid JSON with this exact schema:
{{
  "name": "string",
  "branch": "string",
  "domain": "string",
  "readiness_score": 0-100,
  "readiness_label": "string",
  "total_gaps": number,
  "critical_gaps_count": number,
  "best_role": "string",
  "best_role_fit": 0-100,
  "weeks_to_ready": number,
  "summary": "2-3 sentence analysis",
  "domain_scores": [{{"domain": "str", "score": 0-100}}],
  "gap_tags": [{{"skill": "str", "type": "missing|weak|strong"}}],
  "critical_gaps": [{{"skill": "str", "reason": "str"}}],
  "weak_gaps": [{{"skill": "str", "reason": "str"}}],
  "recommendations": [{{"title": "str", "meta": "resource · time · cost"}}],
  "roadmap": [{{"title": "str", "detail": "str", "status": "done|current|todo"}}],
  "certifications": [{{"name": "str", "meta": "platform · level", "status": "recommended|priority"}}]
}}"""

def analyze_student(profile: dict) -> dict:
    try:
        message = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=1500,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": build_prompt(profile)}]
        )
        raw = message.content[0].text
        # Strip markdown fences if present
        clean = raw.strip()
        if clean.startswith("```"):
            clean = clean.split("```", 2)[1]
            if clean.startswith("json"):
                clean = clean[4:]
            if "```" in clean:
                clean = clean[:clean.rfind("```")]
        clean = clean.strip()
        return json.loads(clean)
    except json.JSONDecodeError as e:
        return {"error": f"AI returned malformed JSON: {str(e)}"}
    except Exception as e:
        return {"error": str(e)}
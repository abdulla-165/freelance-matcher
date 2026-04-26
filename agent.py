import google.generativeai as genai

genai.configure(api_key="YOUR_API_KEY_HERE")

model = genai.GenerativeModel("gemini-2.0-flash")

print("=== FREELANCE JOB MATCHER ===\n")

skills = input("Enter your skills (comma separated): ")
country = input("Which country/region are you looking for jobs in?: ")

prompt = f"""You are an expert freelance job matcher and outreach specialist.

User skills: {skills}
Target country/region: {country}

Task 1: Find 5 realistic ACTIVE freelance jobs matching these skills in {country}.
For each job provide:
- Job title
- Platform (Upwork, Fiverr, Bayt, LinkedIn, etc)
- Pay rate/budget
- Brief description

Task 2: For EACH job, create a customized outreach message:
- If platform is Upwork: professional but concise
- If platform is Bayt: formal and detailed  
- If platform is Fiverr: friendly and brief
- If platform is LinkedIn: professional networking tone

Include what contact method is available (email/WhatsApp/phone).
Show the user exactly what message to send.

IMPORTANT: Only show ACTIVE jobs accepting applications right now."""

response = model.generate_content(prompt)

print("\n=== YOUR MATCHING JOBS & OUTREACH TEMPLATES ===\n")
print(response.text)
print("\n" + "="*50)
print("Copy and customize the messages above, then send them!")
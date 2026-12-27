// Who a posting says may apply. Run: npm run test:eligibility
import { openTo } from "../src/lib/eligibility";

const YES: [string, string][] = [
  ["High School Intern", "Help our team."],
  ["Marketing Intern (High School)", "Help our team."],
  ["Summer Internship for High School Students", ""],
  ["Marketing Intern", "This program is open to high school students in the Bay Area."],
  ["Intern", "Must be a current high school junior or senior."],
  ["Intern", "Applicants must be currently enrolled in high school or college."],
  ["Intern", "We welcome high schoolers and college students."],
  ["Intern", "High school or college students are encouraged to apply."],
  ["Intern", "You are a rising senior in high school with a love of design."],
  ["Intern", "Must be at least 16 years old."],
  ["Student Intern I/II/III", "Minimum Education Requirements: Student Intern I: Current enrollment in a high school or an alternative vocational high-school."],
  ["Summer Intern", "This is a great opportunity for a college student as well as rising high school seniors."],
  ["Intern", "Requirements: 16 years of age or older."],
];
const NO: [string, string][] = [
  ["Marketing Intern", "Compensation $17.50; 25-35 working hours per week expected; 12-month role."],
  ["Marketing Intern", "High school degree. Help plan events."],
  ["Intern", "High school diploma or equivalent required."],
  ["Intern", "Must have a high school diploma. Must be at least 16 years old."],
  ["Education Intern", "Interns will mentor high school students applying to college."],
  ["High School Outreach Intern", "Plan visits. Must be pursuing a bachelor's degree."],
  ["Intern", "Current high school students are not eligible to apply."],
  ["Intern", "We are not accepting high school students at this time."],
  ["Intern", "Open to high school students. Must be at least 18 years old."],
  ["Intern", "Current high school seniors welcome. Applicants must be 18 or older."],
  ["Intern", "Recent high school graduates are welcome to apply."],
  ["Intern", "Currently pursuing a degree in marketing. Must be 16 or older."],
  ["Intern", "We have 15+ years of experience and 16 locations."],
  ["Intern", "Ideal for students or emerging professionals interested in marketing."],
  ["Intern", "You will work with high school students and teachers. Candidates should love teaching."],
  ["Intern", "Internship lasts at least 16 weeks."],
  ["Student Intern, Level IV", "Special Requirements: High school students under 18 years of age must obtain a work permit prior to employment."],
  ["Student Intern", "Any combination equivalent to completion of high school and current enrollment in an accredited college or university."],
  ["Student Intern", "Applicants must bring a letter. This will fulfill proof of enrollment in high school, college, or proof of graduation."],
];
let bad = 0;
for (const [want, set] of [[true, YES], [false, NO]] as const)
  for (const [title, text] of set)
    if ((openTo(title, text, true) === "hs") !== want) {
      bad++;
      console.log(`FAIL  should be ${want ? "open" : "left out"}: ${title} | ${text}`);
    }
console.log(bad ? `${bad} failed` : `All ${YES.length + NO.length} passed`);
process.exit(bad ? 1 : 0);

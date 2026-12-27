import { arrange } from "../menu.mjs";
import { age } from "./age.mjs";
import { date } from "./date.mjs";
import { tax } from "./tax.mjs";
import { kepco } from "./kepco.mjs";
import { heater } from "./heater.mjs";
import { simpleVat } from "./simple-vat.mjs";
import { alba } from "./alba.mjs";
import { juhyuPay } from "./juhyu.mjs";
import { insurance } from "./insurance.mjs";
import { severancePay } from "./severance.mjs";
import { annualLeavePay } from "./annual-leave.mjs";
import { minimumWagePay } from "./minimum-wage.mjs";
import { overtimePayCalc } from "./overtime.mjs";
import { dailyWorkerCalc } from "./daily-worker.mjs";
import { freelancerCalc } from "./freelancer.mjs";
import { wedding } from "./wedding.mjs";
import { holidayLeave } from "./holiday-leave.mjs";
import { sebaetdonCalc } from "./sebaetdon.mjs";
import { charye } from "./charye.mjs";
import { seolgift } from "./seolgift.mjs";
import { schoolBreak } from "./school-break.mjs";
import { waste } from "./waste.mjs";
import { workContract } from "./work-contract.mjs";
import { examPlanner } from "./exam-planner.mjs";
import { size } from "./size.mjs";
import { solarTerms } from "./solar-terms.mjs";
import { folkDays } from "./folk-days.mjs";
import { saju } from "./saju.mjs";
import { seollal } from "./seollal.mjs";
import { greeting } from "./greeting.mjs";
import { calendar } from "./calendar.mjs";

// src: 사이트맵 lastmod·dateModified를 페이지별 실제 수정일(git)로 내기 위한 원본 파일 이름
const from = (list, src) => list.map((c) => ({ ...c, src }));
export const calculators = arrange([...from(age, "age.mjs"), ...from(date, "date.mjs"), ...from(solarTerms, "solar-terms.mjs"), ...from(folkDays, "folk-days.mjs"), ...from(saju, "saju.mjs"), ...from(seollal, "seollal.mjs"), ...from(greeting, "greeting.mjs"), ...from(calendar, "calendar.mjs"), ...from(holidayLeave, "holiday-leave.mjs"), ...from(tax, "tax.mjs"), ...from(simpleVat, "simple-vat.mjs"), ...from(freelancerCalc, "freelancer.mjs"), ...from(kepco, "kepco.mjs"), ...from(heater, "heater.mjs"), ...from(alba, "alba.mjs"), ...from(juhyuPay, "juhyu.mjs"), ...from(insurance, "insurance.mjs"), ...from(severancePay, "severance.mjs"), ...from(annualLeavePay, "annual-leave.mjs"), ...from(minimumWagePay, "minimum-wage.mjs"), ...from(overtimePayCalc, "overtime.mjs"), ...from(dailyWorkerCalc, "daily-worker.mjs"), ...from(wedding, "wedding.mjs"), ...from(sebaetdonCalc, "sebaetdon.mjs"), ...from(charye, "charye.mjs"), ...from(seolgift, "seolgift.mjs"), ...from(schoolBreak, "school-break.mjs"), ...from(waste, "waste.mjs"), ...from(workContract, "work-contract.mjs"), ...from(examPlanner, "exam-planner.mjs"), ...from(size, "size.mjs")]);

// 필수 필드 점검
for (const c of calculators) for (const k of ["slug", "title", "short", "lede", "description", "cat", "form", "info"]) if (!c[k]) throw new Error(`${c.slug || "?"}: ${k} 누락`);
const dup = calculators.map((c) => c.slug).filter((s, i, a) => a.indexOf(s) !== i);
if (dup.length) throw new Error("slug 중복: " + dup);

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollSmoother } from "gsap/ScrollSmoother";

gsap.registerPlugin(ScrollTrigger, SplitText, ScrollToPlugin, ScrollSmoother);

import "./stage";
import { addGenericReveals } from "./generic";

const mm = gsap.matchMedia();
addGenericReveals(mm);

import { COVER_PALETTE } from "../config/BrandConfig.js";
import { drawTradingLaptop } from "./FinancialMetaphors.js";
import { drawHeroCharacter } from "./HeroCharacterRenderer.js";

/**
 * Orchestrates expressive eye-catching 2D Stickman character scenes on covers
 * using HeroCharacterRenderer (thick comic torso, white sclera eyes with glints,
 * action bends, 4-finger cartoon gloves, hollow `!!` & burst cones).
 */
export class StickmanScenes {
  static render(ctx, _stickman, spec, _env = {}) {
    return drawHeroCharacter(ctx, spec);
  }
}

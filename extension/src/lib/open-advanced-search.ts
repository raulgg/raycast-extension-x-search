import { captureException, launchCommand, LaunchType } from "@raycast/api";
import { type AdvancedSearchLaunchContext } from "../features/advanced-search-launch-context";

/** The Advanced Search command name in package.json. */
export const ADVANCED_SEARCH_COMMAND_NAME = "advanced-search";

/** Launches Advanced Search with the launch context and leaves Raycast's windows as they are. Returns whether it launched. */
export async function openAdvancedSearch(launchContext: AdvancedSearchLaunchContext): Promise<boolean> {
  try {
    await launchCommand({ name: ADVANCED_SEARCH_COMMAND_NAME, type: LaunchType.UserInitiated, context: launchContext });
  } catch (error) {
    captureException(error);
    return false;
  }
  return true;
}

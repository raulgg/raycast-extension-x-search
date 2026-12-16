import { Form, showToast, Toast, type LaunchProps } from "@raycast/api";
import { useForm } from "@raycast/utils";
import {
  AccountsSection,
  DatesSection,
  EngagementSection,
  FiltersSection,
  WordsSection,
} from "./components/form-sections";
import { SearchActions } from "./components/search-actions";
import { NOTHING_TO_SEARCH, SEARCH_LINK_DID_NOT_OPEN } from "./features/failure-messages";
import {
  convertFormToSearchConditions,
  isFromDateAfterToDate,
  restoreAdvancedSearchValues,
  validateMinimumCountText,
  type AdvancedSearchDraft,
  type AdvancedSearchValues,
} from "./features/search-form";
import { buildSearchLink, type ResultsTab } from "./features/search-link";
import { writeSearchQuery } from "./features/search-query";
import { openSearchLink } from "./lib/open-search-link";
import { readPreferredTab } from "./lib/preferences";

async function openSearchFromForm(values: AdvancedSearchValues, resultsTab: ResultsTab): Promise<boolean> {
  if (isFromDateAfterToDate(values.fromDate, values.toDate)) {
    await showToast({ style: Toast.Style.Failure, title: "From is after To" });
    return false;
  }
  const searchLink = buildSearchLink(writeSearchQuery(convertFormToSearchConditions(values)), resultsTab);
  if (searchLink === null) {
    await showToast({ style: Toast.Style.Failure, title: NOTHING_TO_SEARCH });
    return false;
  }
  const hasOpened = await openSearchLink(searchLink);
  if (!hasOpened) {
    await showToast({ style: Toast.Style.Failure, title: SEARCH_LINK_DID_NOT_OPEN });
    return false;
  }
  return true;
}

export default function AdvancedSearchCommand(props: LaunchProps<{ draftValues: AdvancedSearchDraft }>) {
  const preferredTab = readPreferredTab();
  // useForm's onSubmit cannot learn which results tab was chosen, so it only reports valid fields.
  const {
    handleSubmit: validateForm,
    itemProps,
    values,
  } = useForm<AdvancedSearchValues>({
    initialValues: restoreAdvancedSearchValues(props.draftValues),
    validation: {
      minReplies: validateMinimumCountText,
      minLikes: validateMinimumCountText,
      minReposts: validateMinimumCountText,
    },
    onSubmit: () => true,
  });
  async function openSearchIfFormIsValid(submitted: AdvancedSearchValues, resultsTab: ResultsTab): Promise<boolean> {
    const isValid = await validateForm(submitted);
    if (isValid !== true) return false;
    return openSearchFromForm(submitted, resultsTab);
  }
  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));
  const searchLink = buildSearchLink(searchQuery, preferredTab);

  return (
    <Form
      enableDrafts
      actions={
        <SearchActions
          searchQuery={searchQuery}
          searchLink={searchLink}
          preferredTab={preferredTab}
          onSearch={openSearchIfFormIsValid}
        />
      }
    >
      <WordsSection itemProps={itemProps} />
      <AccountsSection itemProps={itemProps} />
      <FiltersSection itemProps={itemProps} />
      <EngagementSection itemProps={itemProps} />
      <DatesSection itemProps={itemProps} />
    </Form>
  );
}

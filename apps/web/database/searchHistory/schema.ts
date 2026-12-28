export const SEARCH_HISTORY_STORE = 'searchHistory'
export const SEARCHED_AT_INDEX = 'searchedAt'

export type SearchHistorySchema = {
  [SEARCH_HISTORY_STORE]: {
    key: [userId: string, keyword: string]
    value: { userId: string; keyword: string; searchedAt: number }
    indexes: { [SEARCHED_AT_INDEX]: [userId: string, searchedAt: number] }
  }
}

import { useSyncExternalStore } from 'react'

// 이 API가 없는 브라우저(Chrome 102, Safari 26.2, Firefox 147보다 낮은 버전)가 있다.
const readNavigation = (): Navigation | undefined => window.navigation

const subscribe = (onChange: () => void) => {
  const navigation = readNavigation()
  navigation?.addEventListener('currententrychange', onChange)
  return () => navigation?.removeEventListener('currententrychange', onChange)
}

/**
 * 같은 탭에 이 앱의 이전 화면이 있는지 알려준다. 브라우저가 알려주지 못하면 없는 것으로 본다. (SEARCH-18)
 * `history.length`는 다른 사이트의 화면까지 세므로 쓸 수 없다.
 */
export const useCanGoBack = () =>
  useSyncExternalStore(
    subscribe,
    () => readNavigation()?.canGoBack ?? false,
    () => false,
  )

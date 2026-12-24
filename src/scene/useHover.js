import { useEffect, useState } from 'react'

// Shared hover behaviour: tracks state and shows a pointer cursor
export default function useHover() {
  const [hovered, setHovered] = useState(false)

  useEffect(() => {
    if (!hovered) return
    document.body.style.cursor = 'pointer'
    return () => { document.body.style.cursor = 'auto' }
  }, [hovered])

  const bind = {
    onPointerOver: (e) => { e.stopPropagation(); setHovered(true) },
    onPointerOut: () => setHovered(false),
  }
  return [hovered, bind]
}

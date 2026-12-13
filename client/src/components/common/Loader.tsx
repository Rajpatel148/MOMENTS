import { LoaderCircle } from 'lucide-react'
import useLoader from '../../hooks/useLoader'

function Loader() {
  const { isLoading } = useLoader()

  if (!isLoading) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/70 backdrop-blur-md">
      <div className="flex flex-col items-center justify-center space-y-4">
        <LoaderCircle
          aria-hidden="true"
          className="h-20 w-20 animate-spin text-gray-300"
        />
        
      </div>
    </div>
  )
}

export default Loader

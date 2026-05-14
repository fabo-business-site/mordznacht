import Image from 'next/image'
import Link from 'next/link'
import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'

export type RestaurantsStripItem = {
  id: string
  name: string
  logoUrl?: string | null
  ort?: string | null
}

export function RestaurantsStrip({
  restaurants,
}: {
  restaurants: RestaurantsStripItem[]
}) {
  if (restaurants.length === 0) return null

  return (
    <Section tone="dark" spacing="md">
      <Container size="xl">
        <div className="mb-10 text-center sm:mb-12">
          <Heading
            as="h2"
            size="md"
            eyebrow="Partner-Restaurants"
            className="items-center"
          >
            Gastgeber in Ostschweiz & Liechtenstein
          </Heading>
          <Divider className="mt-6" width="sm" />
        </div>

        <ul className="grid grid-cols-2 gap-px border border-bordeaux-light/10 bg-gold/10 sm:grid-cols-3 lg:grid-cols-5">
          {restaurants.map((restaurant) => (
            <li
              key={restaurant.id}
              className="flex min-h-[140px] flex-col items-center justify-center bg-[#0c0c0c]"
            >
              <Link
                href={`/restaurants/${restaurant.id}`}
                className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 py-8 text-center transition-colors hover:bg-gold/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                {restaurant.logoUrl ? (
                  <Image
                    src={restaurant.logoUrl}
                    alt={`${restaurant.name} Logo`}
                    width={140}
                    height={48}
                    className="mb-1 h-12 w-auto max-w-[140px] object-contain"
                    sizes="140px"
                  />
                ) : null}
                <p className="font-serif text-lg text-foreground sm:text-xl">
                  {restaurant.name}
                </p>
                {restaurant.ort ? (
                  <p className="font-sans text-xs uppercase tracking-wider text-bordeaux-light/70">
                    {restaurant.ort}
                  </p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  )
}

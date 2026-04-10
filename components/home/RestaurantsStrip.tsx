import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'
import type { Restaurant } from '@/lib/airtable/content'

export function RestaurantsStrip({ restaurants }: { restaurants: Restaurant[] }) {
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

        <ul className="grid grid-cols-2 gap-px border border-gold/10 bg-gold/10 sm:grid-cols-3 lg:grid-cols-5">
          {restaurants.map((restaurant) => (
            <li
              key={restaurant.id}
              className="flex min-h-[120px] flex-col items-center justify-center gap-1 bg-[#0c0c0c] px-6 py-8 text-center"
            >
              <p className="font-serif text-lg text-foreground sm:text-xl">
                {restaurant.name}
              </p>
              {restaurant.ort ? (
                <p className="font-sans text-xs uppercase tracking-wider text-gold/70">
                  {restaurant.ort}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  )
}

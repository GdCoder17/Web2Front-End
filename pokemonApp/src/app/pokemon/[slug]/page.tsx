import Link from "next/link";
import "../../../components/PokemonList/PokemonList.css";
import "./pokemon.css";

type PokemonApi = {
  id: number;
  name: string;
  height: number;
  weight: number;
  types: { type: { name: string } }[];
  abilities: { ability: { name: string }; is_hidden: boolean }[];
  stats: { base_stat: number; stat: { name: string } }[];
  moves: { move: { name: string } }[];
  sprites: {
    front_default: string | null;
    other: {
      "official-artwork": { front_default: string | null };
      home: { front_default: string | null };
    };
  };
};

type SpeciesApi = {
  genera: { genus: string; language: { name: string } }[];
  flavor_text_entries: { flavor_text: string; language: { name: string } }[];
  egg_groups: { name: string }[];
  habitat: { name: string } | null;
  capture_rate: number;
  is_legendary: boolean;
  is_mythical: boolean;
};

const statLabels: Record<string, string | undefined> = {
  hp: "PV",
  attack: "Attaque",
  defense: "Défense",
  "special-attack": "Att. spéc.",
  "special-defense": "Déf. spéc.",
  speed: "Vitesse",
};

async function getPokemon(slug: string) {
  try {
    const [pokemonRes, speciesRes] = await Promise.all([
      fetch(`https://pokeapi.co/api/v2/pokemon/${slug}`),
      fetch(`https://pokeapi.co/api/v2/pokemon-species/${slug}`),
    ]);

    if (!pokemonRes.ok || !speciesRes.ok) return null;

    const [pokemon, species] = await Promise.all([
      pokemonRes.json() as Promise<PokemonApi>,
      speciesRes.json() as Promise<SpeciesApi>,
    ]);

    return { pokemon, species };
  } catch {
    return null;
  }
}

export default async function PokemonPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const normalizedSlug = slug.trim().toLowerCase();
  const apiSlug = /^\d+$/.test(normalizedSlug)
    ? String(Number(normalizedSlug))
    : normalizedSlug;
  const data = await getPokemon(apiSlug);

  if (!data) {
    return (
      <main className="pokemon-detail-page">
        <div className="pokemon-detail-glow" aria-hidden="true" />
        <div className="pokemon-detail-missing">
          <h1 className="pokemon-detail-name">Pokémon introuvable</h1>
          <p className="pokemon-detail-description">
            Aucun Pokémon ne correspond à « {slug} ».
          </p>
          <Link className="pokemon-card__more" href="/">
            Retour à la liste
          </Link>
        </div>
      </main>
    );
  }

  const { pokemon, species } = data;
  const artwork =
    pokemon.sprites.other["official-artwork"].front_default ??
    pokemon.sprites.other.home.front_default ??
    pokemon.sprites.front_default;
  const description =
    species.flavor_text_entries.find(
      (entry) => entry.language.name === "fr",
    )?.flavor_text.replace(/\f/g, " ") ??
    species.flavor_text_entries.find(
      (entry) => entry.language.name === "en",
    )?.flavor_text.replace(/\f/g, " ") ??
    "Aucune description disponible.";
  const genus =
    species.genera.find((entry) => entry.language.name === "fr")?.genus ?? "";

  return (
    <main className="pokemon-detail-page">
      <div className="pokemon-detail-glow" aria-hidden="true" />

      <Link className="pokemon-detail-back" href="/">
        ← Retour à la liste
      </Link>

      <div className="pokemon-detail-card">
        <section className="pokemon-detail-info">
          <div className="pokemon-detail-heading">
            <span className="pokemon-detail-number">
              #{String(pokemon.id).padStart(3, "0")}
            </span>
            <h1 className="pokemon-detail-name">{pokemon.name}</h1>
            {genus && <p className="pokemon-detail-genus">{genus}</p>}
          </div>

          <p className="pokemon-detail-description">{description}</p>

          <div className="pokemon-detail-types">
            {pokemon.types.map(({ type }) => (
              <span
                key={type.name}
                className={`pokemon-detail-type pokemon-detail-type--${type.name}`}
              >
                {type.name}
              </span>
            ))}
          </div>

          {(species.is_legendary || species.is_mythical) && (
            <div className="pokemon-detail-badges">
              {species.is_legendary && (
                <span className="pokemon-detail-badge">Légendaire</span>
              )}
              {species.is_mythical && (
                <span className="pokemon-detail-badge">Mythique</span>
              )}
            </div>
          )}

          <section className="pokemon-detail-section">
            <h2 className="pokemon-detail-section__title">Capacités</h2>
            <div className="pokemon-detail-abilities">
              {pokemon.abilities.map(({ ability, is_hidden }) => (
                <div key={ability.name} className="pokemon-detail-ability">
                  <span>{ability.name}</span>
                  {is_hidden && <small>talent caché</small>}
                </div>
              ))}
            </div>
          </section>

          <section className="pokemon-detail-section">
            <h2 className="pokemon-detail-section__title">Statistiques</h2>
            <div className="pokemon-detail-stats">
              {pokemon.stats.map(({ base_stat, stat }) => (
                <div key={stat.name} className="pokemon-detail-stat">
                  <span className="pokemon-detail-stat__label">
                    {statLabels[stat.name] ?? stat.name}
                  </span>
                  <div className="pokemon-detail-stat__track">
                    <div
                      className="pokemon-detail-stat__bar"
                      style={{
                        width: `${Math.min(100, (base_stat / 255) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="pokemon-detail-stat__value">{base_stat}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="pokemon-detail-section">
            <h2 className="pokemon-detail-section__title">Caractéristiques</h2>
            <div className="pokemon-detail-facts">
              <div>
                <span>Taille</span>
                <strong>{(pokemon.height / 10).toFixed(1)} m</strong>
              </div>
              <div>
                <span>Poids</span>
                <strong>{(pokemon.weight / 10).toFixed(1)} kg</strong>
              </div>
              <div>
                <span>Œufs</span>
                <strong>
                  {species.egg_groups.map((group) => group.name).join(", ") ||
                    "—"}
                </strong>
              </div>
              <div>
                <span>Habitat</span>
                <strong>{species.habitat?.name ?? "—"}</strong>
              </div>
              <div>
                <span>Capture</span>
                <strong>{species.capture_rate}</strong>
              </div>
            </div>
          </section>

          <section className="pokemon-detail-section">
            <h2 className="pokemon-detail-section__title">Attaques</h2>
            <div className="pokemon-detail-moves">
              {pokemon.moves.slice(0, 8).map(({ move }) => (
                <span key={move.name} className="pokemon-detail-move">
                  {move.name}
                </span>
              ))}
            </div>
          </section>
        </section>

        <aside className="pokemon-detail-visual">
          <div className="pokemon-detail-orbit" aria-hidden="true" />
          {artwork && (
            <img
              className="pokemon-detail-image"
              src={artwork}
              alt={pokemon.name}
            />
          )}
          <span className="pokemon-detail-visual__caption">{pokemon.name}</span>
        </aside>
      </div>
    </main>
  );
}

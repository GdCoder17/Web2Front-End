"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import "./PokemonList.css";

type PokemonListItem = {
  name: string;
  url: string;
};

type PokemonDetails = {
  description: string;
  types: string[];
};

type PokemonCardProps = {
  pokemon: PokemonListItem;
  isFlipped: boolean;
  onFlip: (id: string) => void;
  details?: PokemonDetails;
  isLoading: boolean;
};

type PokemonListResponse = {
  results: PokemonListItem[];
};

type PokemonResponse = {
  types: { type: { name: string } }[];
};

type FlavorTextEntry = {
  flavor_text: string;
  language: { name: string };
};

type SpeciesResponse = {
  flavor_text_entries: FlavorTextEntry[];
};

type AbilityRef = {
  name: string;
  url: string;
};

type AbilityResponse = {
  pokemon: { pokemon: PokemonListItem }[];
};

function getPokemonId(url: string): string {
  return url.split("/").filter(Boolean).pop() ?? "";
}

function PokemonCard({
  pokemon,
  isFlipped,
  onFlip,
  details,
  isLoading,
}: PokemonCardProps) {
  const pokemonId = getPokemonId(pokemon.url);
  const pokemonName = pokemon.name;
  const pokemonImage = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemonId}.png`;

  return (
    <div
      className={`pokemon-card ${isFlipped ? "pokemon-card--flipped" : ""}`}
      onClick={() => onFlip(pokemonId)}
    >
      <div className="pokemon-card__inner">
        <div className="pokemon-card__face pokemon-card__front">
          <span className="pokemon-card__id">
            #{pokemonId.padStart(3, "0")}
          </span>
          <img
            className="pokemon-card__image"
            src={pokemonImage}
            alt={pokemonName}
          />
          <h2 className="pokemon-card__name">{pokemonName}</h2>
          <span className="pokemon-card__hint">Clique pour en savoir plus</span>
        </div>

        <div className="pokemon-card__face pokemon-card__back">
          <h3 className="pokemon-card__back-title">{pokemonName}</h3>
          <div className="pokemon-card__back-content">
            {isLoading ? (
              <p className="pokemon-card__loading">Chargement...</p>
            ) : details ? (
              <>
                <p className="pokemon-card__description">
                  {details.description}
                </p>
                <div className="pokemon-card__types">
                  {details.types.map((type) => (
                    <span key={type} className="pokemon-card__type">
                      {type}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className="pokemon-card__loading">
                Clique pour charger les infos
              </p>
            )}
          </div>
          <div className="pokemon-card__back-footer">
            <Link
              className="pokemon-card__more"
              href={`/pokemon/${pokemonName}`}
              onClick={(event) => event.stopPropagation()}
            >
              Voir plus
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PokemonList() {
  const [pokemonList, setPokemonList] = useState<PokemonListItem[]>([]);
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [detailsCache, setDetailsCache] = useState<
    Record<string, PokemonDetails>
  >({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [abilitiesIndex, setAbilitiesIndex] = useState<AbilityRef[]>([]);
  const [abilityCache, setAbilityCache] = useState<Record<string, string[]>>(
    {},
  );
  const [abilityLoadingQuery, setAbilityLoadingQuery] = useState<
    string | null
  >(null);

  useEffect(() => {
    async function fetchPokemon() {
      const response = await fetch(
        "https://pokeapi.co/api/v2/pokemon?limit=100",
      );
      const data: PokemonListResponse = await response.json();
      setPokemonList(data.results);
    }
    fetchPokemon();
  }, []);

  const query = search.trim().toLowerCase();
  const abilityLoading = abilityLoadingQuery === query;

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(query), 200);
    return () => window.clearTimeout(timeout);
  }, [query]);

  useEffect(() => {
    async function fetchAbilities() {
      try {
        const response = await fetch(
          "https://pokeapi.co/api/v2/ability?limit=1000",
        );
        const data: { results: AbilityRef[] } = await response.json();
        setAbilitiesIndex(data.results);
      } catch {
        setAbilitiesIndex([]);
      }
    }
    fetchAbilities();
  }, []);

  useEffect(() => {
    if (!debouncedQuery) return;

    const toFetch = abilitiesIndex
      .filter((ability) => ability.name.includes(debouncedQuery))
      .slice(0, 8)
      .filter((ability) => !abilityCache[ability.name]);

    if (toFetch.length === 0) return;

    let cancelled = false;

    Promise.all(
      toFetch.map(async (ability) => {
        const response = await fetch(ability.url);
        const data: AbilityResponse = await response.json();
        return {
          name: ability.name,
          ids: data.pokemon.map((entry) => getPokemonId(entry.pokemon.url)),
        };
      }),
    )
      .then((entries) => {
        if (cancelled) return;
        setAbilityCache((prev) => ({
          ...prev,
          ...Object.fromEntries(entries.map((entry) => [entry.name, entry.ids])),
        }));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setAbilityLoadingQuery((current) =>
            current === debouncedQuery ? null : current,
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [abilitiesIndex, abilityCache, debouncedQuery]);

  async function fetchDetails(id: string) {
    if (detailsCache[id]) return;

    setLoadingId(id);
    try {
      const [pokemonRes, speciesRes] = await Promise.all([
        fetch(`https://pokeapi.co/api/v2/pokemon/${id}`),
        fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`),
      ]);
      const pokemonData: PokemonResponse = await pokemonRes.json();
      const speciesData: SpeciesResponse = await speciesRes.json();

      const frenchEntry = speciesData.flavor_text_entries.find(
        (entry) => entry.language.name === "fr",
      );
      const englishEntry = speciesData.flavor_text_entries.find(
        (entry) => entry.language.name === "en",
      );

      setDetailsCache((prev) => ({
        ...prev,
        [id]: {
          description:
            (frenchEntry || englishEntry)?.flavor_text.replace(/\f/g, " ") ||
            "Aucune description disponible.",
          types: pokemonData.types.map((t) => t.type.name),
        },
      }));
    } finally {
      setLoadingId(null);
    }
  }

  function handleFlip(id: string) {
    if (flippedId === id) {
      setFlippedId(null);
    } else {
      setFlippedId(id);
      fetchDetails(id);
    }
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    const nextQuery = value.trim().toLowerCase();
    const needsAbilities =
      nextQuery.length > 0 &&
      abilitiesIndex.some(
        (ability) =>
          ability.name.includes(nextQuery) && !abilityCache[ability.name],
      );
    setAbilityLoadingQuery(needsAbilities ? nextQuery : null);
  }

  const visiblePokemon = useMemo(() => {
    if (!query) return pokemonList;

    const byNumber = /^\d+$/.test(query);
    const abilityIds = new Set<string>();

    for (const ability of abilitiesIndex) {
      if (!ability.name.includes(query)) continue;
      abilityCache[ability.name]?.forEach((id) => abilityIds.add(id));
    }

    return pokemonList.filter((pokemon) => {
      const id = getPokemonId(pokemon.url);
      return (
        pokemon.name.toLowerCase().startsWith(query) ||
        (byNumber && Number(id) === Number(query)) ||
        abilityIds.has(id)
      );
    });
  }, [abilitiesIndex, abilityCache, pokemonList, query]);

  if (pokemonList.length === 0) {
    return <div className="pokemon-loading">Chargement des Pokémon...</div>;
  }

  return (
    <div className="pokemon-page">
      <h1 className="pokemon-page__title">Pokemon List</h1>
      <p className="pokemon-page__subtitle">
        Clique sur une carte pour la retourner
      </p>

      <div className="pokemon-search">
        <div className="pokemon-search__field">
          <svg
            className="pokemon-search__icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            className="pokemon-search__input"
            type="search"
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Rechercher par nom, numéro ou capacité..."
            aria-label="Rechercher un Pokémon"
            autoComplete="off"
          />
          {search && (
            <button
              className="pokemon-search__clear"
              type="button"
              onClick={() => handleSearchChange("")}
              aria-label="Effacer la recherche"
            >
              ×
            </button>
          )}
        </div>
        {query && (
          <p className="pokemon-search__status">
            {abilityLoading
              ? "Recherche des capacités..."
              : `${visiblePokemon.length} résultat${visiblePokemon.length > 1 ? "s" : ""}`}
          </p>
        )}
      </div>

      {visiblePokemon.length === 0 ? (
        <p className="pokemon-empty">Aucun Pokémon trouvé pour « {search} ».</p>
      ) : (
        <div className="pokemon-grid">
          {visiblePokemon.map((pokemon) => {
            const id = getPokemonId(pokemon.url);
            return (
              <PokemonCard
                key={id}
                pokemon={pokemon}
                isFlipped={flippedId === id}
                onFlip={handleFlip}
                details={detailsCache[id]}
                isLoading={loadingId === id}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

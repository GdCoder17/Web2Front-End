"use client";

import { useState, useEffect } from "react";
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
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
          {isLoading ? (
            <p className="pokemon-card__loading">Chargement...</p>
          ) : details ? (
            <>
              <p className="pokemon-card__description">{details.description}</p>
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

  if (pokemonList.length === 0) {
    return <div className="pokemon-loading">Chargement des Pokémon...</div>;
  }

  return (
    <div className="pokemon-page">
      <h1 className="pokemon-page__title">Pokemon List</h1>
      <p className="pokemon-page__subtitle">
        Clique sur une carte pour la retourner
      </p>

      <div className="pokemon-grid">
        {pokemonList.map((pokemon) => {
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
    </div>
  );
}

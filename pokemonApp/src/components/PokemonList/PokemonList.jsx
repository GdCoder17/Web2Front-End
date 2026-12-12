"use client";

import { useState, useEffect } from "react";
import "./PokemonList.css";

function PokemonCard({ pokemon, isFlipped, onFlip, details, isLoading }) {
  const pokemonId = pokemon.url.split("/").filter(Boolean).pop();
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
  const [pokemonList, setPokemonList] = useState([]);
  const [flippedId, setFlippedId] = useState(null);
  const [detailsCache, setDetailsCache] = useState({});
  const [loadingId, setLoadingId] = useState(null);

  useEffect(() => {
    async function fetchPokemon() {
      const response = await fetch(
        "https://pokeapi.co/api/v2/pokemon?limit=100",
      );
      const data = await response.json();
      setPokemonList(data.results);
    }
    fetchPokemon();
  }, []);

  async function fetchDetails(id) {
    if (detailsCache[id]) return;

    setLoadingId(id);
    try {
      const [pokemonRes, speciesRes] = await Promise.all([
        fetch(`https://pokeapi.co/api/v2/pokemon/${id}`),
        fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`),
      ]);
      const pokemonData = await pokemonRes.json();
      const speciesData = await speciesRes.json();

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

  function handleFlip(id) {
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
          const id = pokemon.url.split("/").filter(Boolean).pop();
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

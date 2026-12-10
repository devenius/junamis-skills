package main

import (
	"encoding/json"
	"net/http"
)

type ticket struct {
	ID     int    `json:"id"`
	Title  string `json:"title"`
	Status string `json:"status"`
}

func ticketsHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode([]ticket{{ID: 1, Title: "printer", Status: "open"}})
}

func newMux() *http.ServeMux {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /tickets", ticketsHandler)
	return mux
}

func main() { _ = http.ListenAndServe(":8080", newMux()) }

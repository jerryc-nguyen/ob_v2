package realtime

import (
	"strconv"
	"sync"
	"sync/atomic"
)

const clientBufferSize = 64

type Hub struct {
	mu         sync.RWMutex
	clients    map[int64]map[string]chan Event
	nextID     atomic.Uint64
	shutdownCh chan struct{}
	closeOnce  sync.Once
}

func NewHub() *Hub {
	return &Hub{
		clients:    make(map[int64]map[string]chan Event),
		shutdownCh: make(chan struct{}),
	}
}

func (h *Hub) Subscribe(userID int64) (string, <-chan Event, func()) {
	clientID := strconv.FormatUint(h.nextID.Add(1), 10)
	ch := make(chan Event, clientBufferSize)

	h.mu.Lock()
	if _, ok := h.clients[userID]; !ok {
		h.clients[userID] = make(map[string]chan Event)
	}
	h.clients[userID][clientID] = ch
	h.mu.Unlock()

	unsub := func() {
		h.mu.Lock()
		if userClients, ok := h.clients[userID]; ok {
			if _, exists := userClients[clientID]; exists {
				delete(userClients, clientID)
				if len(userClients) == 0 {
					delete(h.clients, userID)
				}
			}
		}
		h.mu.Unlock()
	}

	return clientID, ch, unsub
}

func (h *Hub) PublishLocal(recipientIDs []int64, ev Event) {
	h.mu.RLock()
	targets := make([]chan Event, 0, len(recipientIDs))
	for _, uid := range recipientIDs {
		for _, ch := range h.clients[uid] {
			targets = append(targets, ch)
		}
	}
	h.mu.RUnlock()

	for _, ch := range targets {
		select {
		case ch <- ev:
		default:
			// Slow consumer: drop without blocking other recipients.
		}
	}
}

func (h *Hub) CloseAll() {
	h.closeOnce.Do(func() {
		close(h.shutdownCh)
	})
}

func (h *Hub) ShutdownCh() <-chan struct{} {
	return h.shutdownCh
}

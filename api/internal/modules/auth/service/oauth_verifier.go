package service

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"time"

	"ob_v2/api/internal/platform/apperr"
)

type OAuthUserInfo struct {
	Provider string
	UID      string
	Email    string
	Name     string
	Avatar   string
}

type OAuthVerifier interface {
	Verify(ctx context.Context, provider, accessToken, idToken string) (OAuthUserInfo, error)
}

type HTTPOAuthVerifier struct {
	client *http.Client
}

func NewHTTPOAuthVerifier() *HTTPOAuthVerifier {
	return &HTTPOAuthVerifier{
		client: &http.Client{Timeout: 10 * time.Second},
	}
}

func (v *HTTPOAuthVerifier) Verify(ctx context.Context, provider, accessToken, idToken string) (OAuthUserInfo, error) {
	switch provider {
	case "google_oauth2":
		return v.verifyGoogle(ctx, accessToken, idToken)
	case "facebook":
		return v.verifyFacebook(ctx, accessToken)
	default:
		return OAuthUserInfo{}, apperr.Unauthorized("Xác thực OAuth không hợp lệ", nil)
	}
}

func (v *HTTPOAuthVerifier) verifyGoogle(ctx context.Context, accessToken, idToken string) (OAuthUserInfo, error) {
	var endpoint string
	var useBearer bool

	switch {
	case idToken != "":
		endpoint = "https://oauth2.googleapis.com/tokeninfo?id_token=" + url.QueryEscape(idToken)
	case accessToken != "":
		endpoint = "https://www.googleapis.com/oauth2/v3/userinfo"
		useBearer = true
	default:
		return OAuthUserInfo{}, apperr.Unauthorized("Xác thực OAuth không hợp lệ", nil)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return OAuthUserInfo{}, apperr.Unauthorized("Xác thực OAuth không hợp lệ", err)
	}
	if useBearer {
		req.Header.Set("Authorization", "Bearer "+accessToken)
	}

	resp, err := v.client.Do(req)
	if err != nil {
		return OAuthUserInfo{}, apperr.Unauthorized("Xác thực OAuth không hợp lệ", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return OAuthUserInfo{}, apperr.Unauthorized("Xác thực OAuth không hợp lệ", fmt.Errorf("google status %d", resp.StatusCode))
	}

	var data struct {
		Sub     string `json:"sub"`
		Email   string `json:"email"`
		Name    string `json:"name"`
		Picture string `json:"picture"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil || data.Sub == "" {
		return OAuthUserInfo{}, apperr.Unauthorized("Xác thực OAuth không hợp lệ", err)
	}

	return OAuthUserInfo{
		Provider: "google_oauth2",
		UID:      data.Sub,
		Email:    data.Email,
		Name:     data.Name,
		Avatar:   data.Picture,
	}, nil
}

func (v *HTTPOAuthVerifier) verifyFacebook(ctx context.Context, accessToken string) (OAuthUserInfo, error) {
	if accessToken == "" {
		return OAuthUserInfo{}, apperr.Unauthorized("Xác thực OAuth không hợp lệ", nil)
	}

	endpoint := "https://graph.facebook.com/me?fields=id,name,email,picture&access_token=" + url.QueryEscape(accessToken)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return OAuthUserInfo{}, apperr.Unauthorized("Xác thực OAuth không hợp lệ", err)
	}

	resp, err := v.client.Do(req)
	if err != nil {
		return OAuthUserInfo{}, apperr.Unauthorized("Xác thực OAuth không hợp lệ", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return OAuthUserInfo{}, apperr.Unauthorized("Xác thực OAuth không hợp lệ", fmt.Errorf("facebook status %d", resp.StatusCode))
	}

	var data struct {
		ID      string `json:"id"`
		Name    string `json:"name"`
		Email   string `json:"email"`
		Picture struct {
			Data struct {
				URL string `json:"url"`
			} `json:"data"`
		} `json:"picture"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil || data.ID == "" {
		return OAuthUserInfo{}, apperr.Unauthorized("Xác thực OAuth không hợp lệ", err)
	}

	return OAuthUserInfo{
		Provider: "facebook",
		UID:      data.ID,
		Email:    data.Email,
		Name:     data.Name,
		Avatar:   data.Picture.Data.URL,
	}, nil
}

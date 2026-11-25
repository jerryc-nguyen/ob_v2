import { makeAutoObservable } from "mobx";

export class RootStore {
  isLoginModalOpen = false;

  constructor() {
    makeAutoObservable(this);
  }

  openLoginModal = () => {
    this.isLoginModalOpen = true;
  };

  closeLoginModal = () => {
    this.isLoginModalOpen = false;
  };
}

export const rootStore = new RootStore();

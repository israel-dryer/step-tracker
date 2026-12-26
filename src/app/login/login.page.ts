import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class LoginPage {
  loading = false;
  error = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  async signIn() {
    this.loading = true;
    this.error = '';
    try {
      await this.authService.signInWithGoogle();
      this.router.navigate(['/tabs/tab1']);
    } catch (err: any) {
      this.error = err.message || 'Sign in failed';
    } finally {
      this.loading = false;
    }
  }
}

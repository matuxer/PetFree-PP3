package ar.edu.ies9008.petfree;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class PetFreeApplication {

	public static void main(String[] args) {
		SpringApplication.run(PetFreeApplication.class, args);
	}

}
